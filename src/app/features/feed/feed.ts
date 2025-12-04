import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PostService, Post, Comment } from '../../core/services/post.service';
import { AuthService } from '../../core/auth/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { take } from 'rxjs';
import { Timestamp } from '@angular/fire/firestore';
import { LinkifyPipe } from '../../shared/pipes/linkify-pipe';

@Component({
  selector: 'app-feed',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, LinkifyPipe],
  templateUrl: './feed.html'
})
export class Feed implements OnInit {
  http = inject(HttpClient);
  postService = inject(PostService);
  authService = inject(AuthService);
  notificationService = inject(NotificationService);
  
  loading = signal(true);
  error = signal(false);
  articles = signal<any[]>([]);
  communityPosts = signal<Post[]>([]);
  
  // Filtering State
  activeFilter = signal('All');
  activeHashtag = signal<string | null>(null);
  
  filters = ['All', 'Tip', 'Article', 'Idea'];

  // Input for new comments
  newCommentText = signal(''); 

  // --- SHARE & TOAST STATE (NEW) ---
  showToast = signal(false);
  toastMessage = signal('');

  // COMPUTED: Filtered Posts
  filteredPosts = computed(() => {
    const typeFilter = this.activeFilter();
    const tagFilter = this.activeHashtag();
    let posts = this.communityPosts();
    
    // 1. Filter by Type
    if (typeFilter !== 'All') {
      posts = posts.filter(p => p.type === typeFilter);
    }

    // 2. Filter by Hashtag
    if (tagFilter) {
      posts = posts.filter(p => p.tags?.includes(tagFilter));
    }

    return posts;
  });

  // COMPUTED: Trending Topics
  trendingTopics = computed(() => {
    const allTags = this.communityPosts().flatMap(p => p.tags || []);
    const counts: {[key: string]: number} = {};
    allTags.forEach(tag => counts[tag] = (counts[tag] || 0) + 1);
    
    return Object.entries(counts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([tag, count]) => ({ tag, count }));
  });

  ngOnInit() {
    this.loadPosts();
    this.loadNews();
  }

  loadPosts() {
    this.postService.getApprovedPosts().subscribe(posts => {
      this.communityPosts.set(posts);
      this.loading.set(false);
    });
  }

  loadNews() {
    this.http.get<any[]>('http://localhost:3000/api/scrape-news').subscribe({
      next: (data) => this.articles.set(data),
      error: (err) => {
        console.error(err);
        this.error.set(true);
      }
    });
  }

  // --- ACTIONS ---

  setFilter(filter: string) {
    this.activeFilter.set(filter);
    this.activeHashtag.set(null);
  }

  filterByHashtag(tag: string) {
    if (this.activeHashtag() === tag) {
      this.activeHashtag.set(null);
    } else {
      this.activeHashtag.set(tag);
      this.activeFilter.set('All');
    }
  }

  clearHashtag() {
    this.activeHashtag.set(null);
  }

  // --- SHARE FUNCTIONALITY (NEW) ---
  async onShare(post: Post, event: Event) {
    event.stopPropagation(); // Prevent clicking the share button from opening the post details
    event.preventDefault();

    // Construct the shareable URL
    const url = `${window.location.origin}/feed/${post.id}`;
    const shareData = {
      title: post.title,
      text: `Check out this post on EcoSphere: ${post.title}`,
      url: url
    };

    // 1. Try Native Web Share API (Mobile/Modern Browsers)
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        // User cancelled or error, ignore
        console.debug('Share cancelled');
      }
    } 
    // 2. Fallback: Copy to Clipboard
    else {
      try {
        await navigator.clipboard.writeText(url);
        this.triggerToast('Link copied to clipboard! 📋');
      } catch (err) {
        console.error('Failed to copy', err);
        this.triggerToast('Failed to copy link.');
      }
    }
  }

  triggerToast(msg: string) {
    this.toastMessage.set(msg);
    this.showToast.set(true);
    setTimeout(() => this.showToast.set(false), 3000); // Hide after 3 seconds
  }

  toggleLike(post: Post) {
    this.authService.userProfile$.pipe(take(1)).subscribe(user => {
      if (!user) { alert('Login to like posts'); return; }
      
      const isLiked = post.likedBy?.includes(user.uid);

      // Optimistic Update
      this.communityPosts.update(posts => posts.map(p => {
        if (p.id === post.id) {
          return {
            ...p,
            likes: isLiked ? p.likes - 1 : p.likes + 1,
            likedBy: isLiked ? p.likedBy?.filter(id => id !== user.uid) : [...(p.likedBy||[]), user.uid]
          };
        }
        return p;
      }));

      // API Call & Notification
      this.postService.toggleLike(post.id!, user.uid).then(() => {
        if (!isLiked && post.authorId !== user.uid) {
          this.notificationService.send(
            post.authorId,
            `${user.displayName} liked your post "${post.title}"`,
            'info',
            `/feed/${post.id}`
          );
        }
      });
    });
  }

  toggleSave(post: Post) {
    this.authService.userProfile$.pipe(take(1)).subscribe(user => {
      if (!user) { alert('Login to save posts'); return; }

      // Optimistic Update
      this.communityPosts.update(posts => posts.map(p => {
        if (p.id === post.id) {
          const isSaved = p.savedBy?.includes(user.uid);
          return {
            ...p,
            savedBy: isSaved ? p.savedBy?.filter(id => id !== user.uid) : [...(p.savedBy||[]), user.uid]
          };
        }
        return p;
      }));

      this.postService.toggleSave(post.id!, user.uid);
    });
  }

  submitComment(post: Post) {
    if (!this.newCommentText().trim()) return;

    this.authService.userProfile$.pipe(take(1)).subscribe(user => {
      if (!user) { alert('Login to comment'); return; }

      const newComment: Comment = {
        authorId: user.uid,
        authorName: user.displayName || 'User',
        text: this.newCommentText(),
        createdAt: Timestamp.now()
      };

      // Optimistic Update
      this.communityPosts.update(posts => posts.map(p => {
        if (p.id === post.id) {
          return { ...p, comments: [...(p.comments || []), newComment] };
        }
        return p;
      }));

      this.postService.addComment(post.id!, newComment).then(() => {
        if (post.authorId !== user.uid) {
          this.notificationService.send(
            post.authorId,
            `${user.displayName} commented on "${post.title}"`,
            'info',
            `/feed/${post.id}`
          );
        }
        this.newCommentText.set(''); // Clear input
      });
    });
  }
}