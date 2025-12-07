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
  
  // Updated type to match RSS feed structure
  articles = signal<{title: string, link: string}[]>([]);
  communityPosts = signal<Post[]>([]);
  
  // Filtering State
  activeFilter = signal('All');
  activeHashtag = signal<string | null>(null);
  
  filters = ['All', 'Tip', 'Article', 'Idea'];

  // Input for new comments
  newCommentText = signal(''); 

  // --- SHARE & TOAST STATE ---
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
    // 1. ScienceDaily Sustainability RSS Feed URL
    const RSS_URL = 'https://www.sciencedaily.com/rss/earth_climate/sustainability.xml';
    
    // 2. Use rss2json API to convert XML to JSON and bypass browser CORS restrictions
    // This allows the frontend to fetch data without a backend server.
    const API_ENDPOINT = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(RSS_URL)}`;

    this.http.get<any>(API_ENDPOINT).subscribe({
      next: (data) => {
        if (data.status === 'ok' && data.items) {
          // Map the RSS items to a clean format
          const mappedArticles = data.items.slice(0, 6).map((item: any) => ({
            title: item.title,
            link: item.link
          }));
          this.articles.set(mappedArticles);
        } else {
          console.error('RSS API Status not OK');
          this.error.set(true);
        }
      },
      error: (err) => {
        console.error('Failed to fetch news feed', err);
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

  // --- SHARE FUNCTIONALITY ---
  async onShare(post: Post, event: Event) {
    event.stopPropagation();
    event.preventDefault();

    const url = `${window.location.origin}/feed/${post.id}`;
    const shareData = {
      title: post.title,
      text: `Check out this post on EcoSphere: ${post.title}`,
      url: url
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        console.debug('Share cancelled');
      }
    } 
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
    setTimeout(() => this.showToast.set(false), 3000);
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
        this.newCommentText.set(''); 
      });
    });
  }
}