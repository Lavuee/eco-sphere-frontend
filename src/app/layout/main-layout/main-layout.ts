import { Component, inject, signal } from '@angular/core'; // <--- Added signal
import { RouterLink, RouterOutlet, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/auth/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { PostService } from '../../core/services/post.service';
import { EventService } from '../../core/services/event.service';
import { Observable, combineLatest, of, switchMap, map, forkJoin } from 'rxjs';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule],
  templateUrl: './main-layout.html'
})
export class MainLayout {
  public auth = inject(AuthService);
  private notificationService = inject(NotificationService);
  private postService = inject(PostService);
  private eventService = inject(EventService);

  // LOGOUT MODAL STATE
  showLogoutModal = signal(false); // <--- NEW

  // 1. User Notification Counter
  unreadCount$: Observable<number> = this.auth.userProfile$.pipe(
    switchMap(user => {
      if (user) return this.notificationService.getUnreadCount(user.uid);
      return of(0);
    })
  );

  // 2. Admin Pending Counter
  adminPendingCount$: Observable<number> = this.auth.userProfile$.pipe(
    switchMap(user => {
      if (user && user.role === 'admin') {
        return combineLatest([
          this.postService.getPendingPosts(),
          this.eventService.getPendingEvents()
        ]).pipe(
          map(([posts, events]) => posts.length + events.length)
        );
      }
      return of(0);
    })
  );

  // 3. ECO SCORE CALCULATION
  ecoScore$: Observable<number> = this.auth.userProfile$.pipe(
    switchMap(user => {
      if (!user) return of(0);
      return forkJoin({
        posts: this.postService.getApprovedPosts(),
        events: this.eventService.getApprovedEvents()
      }).pipe(
        map(({ posts, events }) => {
          const myPostCount = posts.filter(p => p.authorId === user.uid).length;
          const myEventCount = events.filter(e => e.authorId === user.uid).length;
          return (myPostCount * 10) + (myEventCount * 20);
        })
      );
    })
  );

  // --- ACTIONS ---

  openLogoutModal() {
    this.showLogoutModal.set(true);
  }

  closeLogoutModal() {
    this.showLogoutModal.set(false);
  }

  confirmLogout() {
    this.showLogoutModal.set(false);
    this.auth.logout();
  }
}