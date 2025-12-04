import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { debounceTime, distinctUntilChanged, Subject, switchMap } from 'rxjs';

interface WasteItem {
  name: string;
  type: string;
  instructions: string;
  tips: string;
  icon: string;
}

@Component({
  selector: 'app-waste-guide',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="max-w-6xl mx-auto">
      
      <div class="mb-8">
        <h2 class="text-3xl font-bold text-gray-800 flex items-center gap-2">
          <i class="fas fa-search text-emerald-500"></i> Waste Sorting Guide
        </h2>
        <p class="text-gray-500 mt-1">Search our database for proper disposal instructions.</p>
      </div>

      <div class="bg-white p-2 rounded-xl shadow-sm border border-gray-200 mb-6 flex items-center">
        <i class="fas fa-search text-gray-400 ml-4"></i>
        <input 
          type="text" 
          [ngModel]="searchQuery()"
          (ngModelChange)="onSearchChange($event)"
          placeholder="Search for items (e.g., plastic, battery, pizza...)" 
          class="w-full p-3 outline-none text-gray-700 placeholder-gray-400"
        >
      </div>

      <div class="flex flex-wrap gap-3 mb-8">
        <button 
          *ngFor="let filter of filters"
          (click)="setFilter(filter)"
          [class.bg-gray-800]="activeFilter() === filter"
          [class.text-white]="activeFilter() === filter"
          [class.bg-white]="activeFilter() !== filter"
          [class.text-gray-600]="activeFilter() !== filter"
          class="px-4 py-2 rounded-full text-sm font-medium shadow-sm border border-gray-200 transition hover:bg-gray-50">
          {{ filter }}
        </button>
      </div>

      <div *ngIf="loading()" class="text-center py-12 text-gray-400">
        <i class="fas fa-spinner fa-spin text-2xl mb-2"></i>
        <p>Searching database...</p>
      </div>

      <div *ngIf="!loading()" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        <div *ngFor="let item of items()" class="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition">
          
          <div class="flex justify-between items-start mb-4">
            <div>
              <h3 class="text-lg font-bold text-gray-800">{{ item.name }}</h3>
              <span [ngClass]="getBadgeClass(item.type)" class="inline-block px-2 py-1 rounded text-[10px] font-bold mt-1 uppercase tracking-wide">
                {{ item.type }}
              </span>
            </div>
            <div class="w-10 h-10 bg-gray-50 rounded-lg flex items-center justify-center text-gray-500">
               <i [class]="item.icon" class="text-xl"></i>
            </div>
          </div>

          <div class="mb-4">
            <h4 class="text-xs font-bold text-gray-400 uppercase mb-1">Instructions</h4>
            <p class="text-sm text-gray-600 leading-relaxed">{{ item.instructions }}</p>
          </div>

          <div class="pt-4 border-t border-gray-50">
            <h4 class="text-xs font-bold text-yellow-600 mb-1 flex items-center gap-1">
              <i class="fas fa-lightbulb"></i> Tip:
            </h4>
            <p class="text-xs text-gray-500">{{ item.tips }}</p>
          </div>

        </div>
      </div>

      <div *ngIf="!loading() && items().length === 0" class="text-center py-20 bg-white rounded-xl border border-dashed border-gray-200">
        <div class="text-gray-300 text-5xl mb-4"><i class="fas fa-search"></i></div>
        <p class="text-gray-500">No matching items found.</p>
      </div>

    </div>
  `
})
export class WasteGuide implements OnInit {
  http = inject(HttpClient);

  items = signal<WasteItem[]>([]);
  searchQuery = signal('');
  activeFilter = signal('All');
  loading = signal(false);

  filters = ['All', 'Recyclable', 'Compost', 'Hazardous', 'Electronic', 'Landfill', 'Special'];
  
  // Subject for debouncing search (prevents spamming the API)
  private searchSubject = new Subject<string>();

  ngOnInit() {
    this.fetchItems(); // Initial load

    // Set up search debouncer (wait 300ms after typing stops)
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(value => {
      this.searchQuery.set(value);
      this.fetchItems();
    });
  }

  onSearchChange(value: string) {
    this.searchSubject.next(value);
  }

  setFilter(filter: string) {
    this.activeFilter.set(filter);
    this.fetchItems();
  }

  fetchItems() {
    this.loading.set(true);
    const query = this.searchQuery();
    const type = this.activeFilter();

    // Call our Node.js Backend API
    this.http.get<WasteItem[]>(`http://localhost:3000/api/waste-guide?search=${query}&type=${type}`)
      .subscribe({
        next: (data) => {
          this.items.set(data);
          this.loading.set(false);
        },
        error: (err) => {
          console.error('API Error:', err);
          this.loading.set(false);
        }
      });
  }

  getBadgeClass(type: string) {
    switch(type) {
      case 'Recyclable': return 'bg-green-100 text-green-800';
      case 'Compost': return 'bg-yellow-100 text-yellow-800';
      case 'Hazardous': return 'bg-red-100 text-red-800';
      case 'Electronic': return 'bg-blue-100 text-blue-800';
      case 'Special': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }
}