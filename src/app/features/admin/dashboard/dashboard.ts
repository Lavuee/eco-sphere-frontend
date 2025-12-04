import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PostService, Post } from '../../../core/services/post.service';
import { EventService, EcoEvent } from '../../../core/services/event.service';
import { NotificationService } from '../../../core/services/notification.service';
import { AdminService } from '../../../core/services/admin.service'; // <--- IMPORT ADDED

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="max-w-6xl mx-auto relative">
      
      <div class="mb-8">
        <h2 class="text-3xl font-bold text-gray-800 flex items-center gap-3">
          <i class="fas fa-user-shield text-purple-600"></i> Admin Dashboard
        </h2>
        <p class="text-gray-500 mt-1">Review and moderate user content.</p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div class="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <div class="flex items-center gap-2 text-purple-700 font-bold mb-2">
              <i class="far fa-file-alt"></i> Pending Posts
            </div>
            <div class="text-4xl font-bold text-gray-800">{{ pendingPosts().length }}</div>
          </div>
          <div class="w-12 h-12 bg-purple-50 rounded-full flex items-center justify-center text-purple-600"><i class="fas fa-tasks"></i></div>
        </div>

        <div class="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <div class="flex items-center gap-2 text-purple-700 font-bold mb-2">
              <i class="far fa-calendar"></i> Pending Events
            </div>
             <div class="text-4xl font-bold text-gray-800">{{ pendingEvents().length }}</div>
          </div>
          <div class="w-12 h-12 bg-purple-50 rounded-full flex items-center justify-center text-purple-600"><i class="fas fa-clock"></i></div>
        </div>
      </div>

      <div class="bg-white rounded-xl shadow-sm border border-gray-100 min-h-[400px]">
        
        <div class="px-6 pt-6 border-b border-gray-100 flex gap-4">
          <button (click)="activeTab.set('posts')" [class.bg-purple-50]="activeTab() === 'posts'" class="px-6 py-2 rounded-t-lg text-sm font-bold transition">Pending Posts</button>
          <button (click)="activeTab.set('events')" [class.bg-purple-50]="activeTab() === 'events'" class="px-6 py-2 rounded-t-lg text-sm font-bold transition">Pending Events</button>
        </div>

        <div *ngIf="activeTab() === 'posts'">
          <div *ngFor="let post of pendingPosts()" class="p-6 border-b border-gray-50 flex justify-between gap-4">
             <div class="flex-1">
               <h4 class="font-bold text-gray-800">{{ post.title }}</h4>
               <p class="text-sm text-gray-500">by {{ post.authorName }}</p>
               <p class="text-gray-600 text-sm mt-1">{{ post.content }}</p>
             </div>
             <div class="flex gap-2 items-start">
               <button (click)="openRejectModal(post.id!, post.authorId, 'post')" class="text-red-500 font-bold px-3 py-1 bg-red-50 rounded hover:bg-red-100 transition">Reject</button>
               <button (click)="approvePost(post)" class="bg-emerald-500 text-white font-bold px-4 py-1 rounded hover:bg-emerald-600 transition">Approve</button>
             </div>
          </div>
          <div *ngIf="pendingPosts().length === 0" class="p-20 text-center text-gray-400">No pending posts.</div>
        </div>

        <div *ngIf="activeTab() === 'events'">
           <div *ngFor="let event of pendingEvents()" class="p-6 border-b border-gray-50 flex justify-between gap-4">
             <div class="flex-1">
               <h4 class="font-bold text-gray-800">{{ event.title }}</h4>
               <p class="text-sm text-gray-500">{{ event.date }} • {{ event.location }}</p>
               <p class="text-gray-600 text-xs mt-2">{{ event.description }}</p>
             </div>
             <div class="flex gap-2 items-start">
               <button (click)="openRejectModal(event.id!, event.authorId, 'event')" class="text-red-500 font-bold px-3 py-1 bg-red-50 rounded hover:bg-red-100 transition">Reject</button>
               <button (click)="approveEvent(event)" class="bg-emerald-500 text-white font-bold px-4 py-1 rounded hover:bg-emerald-600 transition">Approve</button>
             </div>
          </div>
          <div *ngIf="pendingEvents().length === 0" class="p-20 text-center text-gray-400">No pending events.</div>
        </div>

      </div>

      <div *ngIf="showRejectModal()" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div class="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 animate-fade-in">
          
          <div class="text-center mb-6">
            <div class="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 text-red-500 text-2xl">
              <i class="fas fa-exclamation-triangle"></i>
            </div>
            <h3 class="text-xl font-bold text-gray-800">Reject Request?</h3>
            <p class="text-gray-500 mt-2 text-sm">
              Are you sure you want to reject this item? The user will be notified.
            </p>
          </div>

          <div class="flex gap-3">
            <button (click)="closeRejectModal()" class="flex-1 py-2.5 border border-gray-300 rounded-lg font-bold text-gray-700 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button (click)="confirmReject()" class="flex-1 py-2.5 bg-red-500 text-white rounded-lg font-bold hover:bg-red-600 transition shadow-md">
              Yes, Reject
            </button>
          </div>

        </div>
      </div>

    </div>
  `,
  styles: [`
    @keyframes fade-in {
      from { opacity: 0; transform: scale(0.95); }
      to { opacity: 1; transform: scale(1); }
    }
    .animate-fade-in {
      animation: fade-in 0.2s ease-out forwards;
    }
  `]
})
export class Dashboard implements OnInit {
  postService = inject(PostService);
  eventService = inject(EventService);
  notificationService = inject(NotificationService);
  adminService = inject(AdminService); // <--- INJECTED ADMIN SERVICE

  activeTab = signal<'posts'|'events'>('posts');
  pendingPosts = signal<Post[]>([]);
  pendingEvents = signal<EcoEvent[]>([]);

  // Modal State
  showRejectModal = signal(false);
  itemToReject = signal<{id: string, authorId: string, type: 'post' | 'event'} | null>(null);

  ngOnInit() {
    this.fetchData();
  }

  fetchData() {
    this.postService.getPendingPosts().subscribe(posts => this.pendingPosts.set(posts));
    this.eventService.getPendingEvents().subscribe(events => this.pendingEvents.set(events));
  }

  // --- APPROVE ACTIONS ---
  
  approvePost(post: Post) { 
    // UPDATED: Uses AdminService to update status AND decrement the global counter
    this.adminService.approvePost(post.id!).then(() => {
      this.pendingPosts.update(list => list.filter(p => p.id !== post.id));
      this.notificationService.send(post.authorId, `Your post "${post.title}" has been approved!`, 'success');
    });
  }

  approveEvent(event: EcoEvent) { 
    // Kept EventService for now as AdminService logic for events wasn't fully defined
    this.eventService.updateStatus(event.id!, 'approved').then(() => {
      this.pendingEvents.update(list => list.filter(e => e.id !== event.id));
      this.notificationService.send(event.authorId, `Event "${event.title}" has been approved!`, 'success');
    });
  }

  // --- REJECT MODAL ACTIONS ---

  openRejectModal(id: string, authorId: string, type: 'post' | 'event') {
    this.itemToReject.set({ id, authorId, type });
    this.showRejectModal.set(true);
  }

  closeRejectModal() {
    this.showRejectModal.set(false);
    this.itemToReject.set(null);
  }

  confirmReject() {
    const item = this.itemToReject();
    if (!item) return;

    if (item.type === 'post') {
      // UPDATED: Uses AdminService for rejection to update global counter
      this.adminService.rejectPost(item.id).then(() => {
        this.pendingPosts.update(list => list.filter(p => p.id !== item.id));
        this.notificationService.send(item.authorId, 'Your post was declined by the admin.', 'error');
        this.closeRejectModal();
      });
    } else {
      this.eventService.updateStatus(item.id, 'rejected').then(() => {
        this.pendingEvents.update(list => list.filter(e => e.id !== item.id));
        this.notificationService.send(item.authorId, 'Your event request was declined.', 'error');
        this.closeRejectModal();
      });
    }
  }
}