import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { PostService, Post } from '../../core/services/post.service';
import { EventService, EcoEvent } from '../../core/services/event.service';
import { switchMap, of, forkJoin, map } from 'rxjs';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './profile.html'
})
export class Profile implements OnInit {
  auth = inject(AuthService);
  postService = inject(PostService);
  eventService = inject(EventService);

  // Data Signals
  myPosts = signal<Post[]>([]);
  savedPosts = signal<Post[]>([]);
  myEvents = signal<EcoEvent[]>([]);
  loading = signal(true);
  
  // UI State
  activeTab = signal<'posts' | 'saved' | 'events'>('posts');

  // Computed Stats
  stats = computed(() => {
    const postCount = this.myPosts().length;
    const eventCount = this.myEvents().length;
    const savedCount = this.savedPosts().length;
    
    // Gamification
    const points = (postCount * 10) + (eventCount * 20);
    
    let badgeCount = 0;
    if (points > 0) badgeCount++;
    if (points > 50) badgeCount++;
    if (points > 100) badgeCount++;

    return { postCount, eventCount, savedCount, points, badgeCount };
  });

  ngOnInit() {
    this.auth.userProfile$.pipe(
      switchMap(user => {
        if (!user) return of({ allPosts: [], events: [] });
        
        return forkJoin({
          allPosts: this.postService.getApprovedPosts(),
          events: this.eventService.getApprovedEvents().pipe(
            map(events => events.filter(e => e.authorId === user.uid))
          )
        });
      })
    ).subscribe({
      next: (data) => {
        // FIX: Use the public getter 'currentUser' instead of 'auth.auth'
        const user = this.auth.currentUser; 
        
        if (user) {
          // Filter: My Posts
          this.myPosts.set(data.allPosts.filter(p => p.authorId === user.uid));
          
          // Filter: Saved Posts
          this.savedPosts.set(data.allPosts.filter(p => p.savedBy?.includes(user.uid)));
          
          this.myEvents.set(data.events);
        }
        this.loading.set(false);
      },
      error: (err) => console.error(err)
    });
  }
}