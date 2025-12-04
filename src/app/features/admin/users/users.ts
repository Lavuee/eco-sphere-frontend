import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { UserProfile } from '../../../core/models/user.model';

interface AdminUserView extends UserProfile {
  status?: 'active' | 'banned';
}

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="max-w-6xl mx-auto">
      
      <div class="mb-8">
        <h2 class="text-3xl font-bold text-gray-800 flex items-center gap-3">
          <i class="fas fa-users-cog text-purple-600"></i> User Management
        </h2>
        <p class="text-gray-500 mt-1">Manage {{ users().length }} registered users.</p>
      </div>

      <div class="bg-white p-4 rounded-xl shadow-sm border border-gray-200 mb-6 flex items-center">
        <i class="fas fa-search text-gray-400 ml-2 mr-4"></i>
        <input 
          [(ngModel)]="searchTerm"
          (input)="filterUsers()"
          type="text" 
          placeholder="Search users by name or email..." 
          class="w-full outline-none text-gray-700 placeholder-gray-400"
        >
      </div>

      <div class="space-y-4">
        
        <div *ngIf="loading()" class="text-center py-10 text-gray-400">
          <i class="fas fa-spinner fa-spin text-2xl"></i> Loading users...
        </div>

        <div *ngIf="!loading() && filteredUsers().length === 0" class="text-center py-10 text-gray-400 bg-white rounded-xl border border-dashed border-gray-300">
          No users found (or database is empty).
        </div>

        <div *ngFor="let user of filteredUsers()" class="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row items-center justify-between gap-4 transition hover:shadow-md">
          
          <div class="flex items-center gap-4 w-full">
            <div class="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-xl shadow-sm"
                 [ngClass]="user.role === 'admin' ? 'bg-purple-500' : 'bg-emerald-500'">
              {{ user.displayName ? user.displayName.charAt(0).toUpperCase() : 'U' }}
            </div>
            
            <div>
              <div class="flex items-center gap-2">
                <h3 class="font-bold text-lg text-gray-900">{{ user.displayName || 'Unknown User' }}</h3>
                
                <span *ngIf="user.role === 'admin'" class="bg-purple-100 text-purple-700 text-[10px] px-2 py-0.5 rounded font-bold uppercase">Admin</span>
                
                <span *ngIf="user.status === 'banned'" class="bg-red-100 text-red-700 text-[10px] px-2 py-0.5 rounded font-bold uppercase">Banned</span>
              </div>
              
              <div class="text-gray-500 text-sm">{{ user.email }}</div>
              <div class="text-xs text-gray-400 mt-1">
                 UID: {{ user.uid | slice:0:8 }}...
              </div>
            </div>
          </div>
          
          <div class="flex gap-2" *ngIf="user.role !== 'admin'"> 
            <button 
              *ngIf="user.status !== 'banned'"
              (click)="toggleStatus(user, false)"
              class="text-red-500 bg-red-50 hover:bg-red-100 px-4 py-2 rounded-lg text-sm font-bold transition whitespace-nowrap border border-red-100">
              Deactivate
            </button>

            <button 
              *ngIf="user.status === 'banned'"
              (click)="toggleStatus(user, true)"
              class="text-green-600 bg-green-50 hover:bg-green-100 px-4 py-2 rounded-lg text-sm font-bold transition whitespace-nowrap border border-green-100">
              Activate
            </button>
          </div>

        </div>

      </div>
    </div>
  `
})
export class Users implements OnInit {
  adminService = inject(AdminService);
  
  users = signal<AdminUserView[]>([]);
  filteredUsers = signal<AdminUserView[]>([]);
  loading = signal(true);
  searchTerm = '';

  ngOnInit() {
    console.log('🚀 Initializing Users Component...');
    
    this.adminService.getAllUsers().subscribe({
      next: (data) => {
        console.log('✅ Users Data Received:', data);
        this.users.set(data);
        this.filterUsers();
        this.loading.set(false);
      },
      error: (err) => {
        console.error('❌ Error fetching users:', err);
        this.loading.set(false);
      }
    });
  }

  filterUsers() {
    const term = this.searchTerm.toLowerCase();
    const filtered = this.users().filter(u => 
      (u.displayName?.toLowerCase().includes(term) || false) || 
      (u.email?.toLowerCase().includes(term) || false)
    );
    this.filteredUsers.set(filtered);
  }

  toggleStatus(user: AdminUserView, isActive: boolean) {
    const action = isActive ? 'Activate' : 'Ban';
    if(confirm(`Are you sure you want to ${action} ${user.displayName}?`)) {
      this.adminService.toggleUserStatus(user.uid, isActive);
    }
  }
}