import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="max-w-6xl mx-auto">
      
      <div class="mb-8">
        <h2 class="text-3xl font-bold text-gray-800 flex items-center gap-3">
          <i class="fas fa-chart-line text-purple-600"></i> Analytics Dashboard
        </h2>
        <p class="text-gray-500 mt-1">Real-time platform insights.</p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        
        <div class="bg-blue-500 text-white p-6 rounded-xl shadow-lg flex items-center justify-between relative overflow-hidden">
           <div class="relative z-10">
             <div class="text-xs opacity-80 mb-1 uppercase tracking-wider font-bold">Total Users</div>
             <div class="text-4xl font-black">{{ stats().users }}</div>
           </div>
           <i class="fas fa-user-friends text-6xl opacity-20 absolute -right-4 -bottom-4 transform rotate-12"></i>
        </div>

        <div class="bg-emerald-500 text-white p-6 rounded-xl shadow-lg flex items-center justify-between relative overflow-hidden">
           <div class="relative z-10">
             <div class="text-xs opacity-80 mb-1 uppercase tracking-wider font-bold">Total Posts</div>
             <div class="text-4xl font-black">{{ stats().posts }}</div>
           </div>
           <i class="far fa-file-alt text-6xl opacity-20 absolute -right-4 -bottom-4 transform rotate-12"></i>
        </div>

        <div class="bg-purple-500 text-white p-6 rounded-xl shadow-lg flex items-center justify-between relative overflow-hidden">
           <div class="relative z-10">
             <div class="text-xs opacity-80 mb-1 uppercase tracking-wider font-bold">Total Events</div>
             <div class="text-4xl font-black">{{ stats().events }}</div>
           </div>
           <i class="far fa-calendar text-6xl opacity-20 absolute -right-4 -bottom-4 transform rotate-12"></i>
        </div>

      </div>

      <div class="bg-white p-8 rounded-xl shadow-sm border border-gray-100">
          <h3 class="font-bold text-gray-800 mb-6">Engagement Overview</h3>
          <div class="h-64 bg-gray-50 rounded flex items-center justify-center text-gray-400">
             <p>Chart data visualization coming soon...</p>
          </div>
      </div>

    </div>
  `
})
export class Analytics implements OnInit {
  adminService = inject(AdminService);
  
  stats = signal({ users: 0, posts: 0, events: 0 });

  async ngOnInit() {
    // Fetch real counts from Firestore
    const data = await this.adminService.getDashboardStats();
    this.stats.set(data);
  }
}