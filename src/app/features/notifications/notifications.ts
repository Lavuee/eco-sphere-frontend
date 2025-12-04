import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router'; // <--- Import Router
import { AuthService } from '../../core/auth/auth.service';
import { NotificationService, AppNotification } from '../../core/services/notification.service';
import { switchMap, of } from 'rxjs';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="max-w-4xl mx-auto">
      
      <div class="mb-6 flex justify-between items-end">
        <div>
          <h2 class="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <i class="far fa-bell text-emerald-500"></i> Notifications
          </h2>
          <p class="text-gray-500 text-sm">Stay updated with your community activity.</p>
        </div>
        <div *ngIf="notifications().length > 0" class="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full">
          {{ notifications().length }} New
        </div>
      </div>

      <div *ngIf="loading()" class="space-y-4">
         <div class="h-20 bg-white rounded-xl shadow-sm animate-pulse"></div>
         <div class="h-20 bg-white rounded-xl shadow-sm animate-pulse"></div>
      </div>

      <div *ngIf="!loading() && notifications().length === 0" class="bg-white rounded-xl shadow-sm p-20 flex flex-col items-center justify-center text-center border border-gray-100 min-h-[400px]">
        <div class="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-6 text-gray-300">
           <i class="far fa-bell-slash text-3xl"></i>
        </div>
        <h3 class="text-lg font-bold text-gray-800">All caught up!</h3>
        <p class="text-gray-400 text-sm mt-2">No new notifications.</p>
      </div>

      <div class="space-y-3">
        <div *ngFor="let notif of notifications()" 
             class="bg-white p-5 rounded-xl shadow-sm border-l-4 flex items-start gap-4 transition hover:shadow-md cursor-pointer"
             [ngClass]="{
               'border-emerald-500': notif.type === 'success',
               'border-red-500': notif.type === 'error',
               'border-blue-500': notif.type === 'info',
               'opacity-60': notif.read
             }"
             (click)="handleClick(notif)">
          
          <div class="mt-1">
            <i *ngIf="notif.type === 'success'" class="fas fa-check-circle text-emerald-500 text-xl"></i>
            <i *ngIf="notif.type === 'error'" class="fas fa-times-circle text-red-500 text-xl"></i>
            <i *ngIf="notif.type === 'info'" class="fas fa-info-circle text-blue-500 text-xl"></i>
          </div>

          <div class="flex-1">
            <p class="text-gray-800 font-medium">{{ notif.message }}</p>
            <p class="text-xs text-gray-400 mt-1">
              {{ notif.createdAt?.toDate() | date:'medium' }}
            </p>
          </div>

          <div *ngIf="!notif.read" class="w-2 h-2 bg-emerald-500 rounded-full mt-2"></div>

        </div>
      </div>

    </div>
  `
})
export class Notifications implements OnInit {
  auth = inject(AuthService);
  notificationService = inject(NotificationService);
  router = inject(Router);
  
  notifications = signal<AppNotification[]>([]);
  loading = signal(true);

  ngOnInit() {
    this.auth.userProfile$.pipe(
      switchMap(user => {
        if (user) return this.notificationService.getUserNotifications(user.uid);
        return of([]);
      })
    ).subscribe(data => {
      this.notifications.set(data);
      this.loading.set(false);
    });
  }

  handleClick(notif: AppNotification) {
    // 1. Mark as read
    this.notificationService.markAsRead(notif.id!);
    
    // 2. Navigate if link exists
    if (notif.link) {
      this.router.navigateByUrl(notif.link);
    }
  }
}