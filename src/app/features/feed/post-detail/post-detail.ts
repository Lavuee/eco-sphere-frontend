import { Component, inject, signal, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PostService, Post, Comment } from '../../../core/services/post.service';
import { AuthService } from '../../../core/auth/auth.service';
import { Timestamp } from '@angular/fire/firestore';
import { take } from 'rxjs';
import { LinkifyPipe } from '../../../shared/pipes/linkify-pipe';

@Component({
  selector: 'app-post-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, LinkifyPipe],
  template: `
    <div class="max-w-3xl mx-auto p-4">
      
      <!-- Back Button -->
      <button routerLink="/feed" class="flex items-center gap-2 text-gray-600 font-bold mb-6 hover:text-emerald-600 transition">
        <i class="fas fa-arrow-left"></i> Back to Feed
      </button>

      <!-- Loading/Error -->
      <div *ngIf="loading()" class="text-center py-10 text-gray-400">Loading post...</div>
      <div *ngIf="!loading() && !post()" class="text-center py-10 text-red-400">Post not found.</div>

      <!-- Post Content -->
      <div *ngIf="post() as p">
        
        <div class="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 mb-6">
          
          <!-- Header -->
          <div class="flex items-center justify-between mb-6">
             <div class="flex items-center gap-4">
               <div class="w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center text-white font-bold text-xl uppercase">
                 {{ p.authorName.charAt(0) }}
               </div>
               <div>
                 <h3 class="font-bold text-gray-900 text-lg">{{ p.authorName }}</h3>
                 <div class="flex items-center gap-2 text-sm text-gray-500">
                   <span>{{ p.createdAt?.toDate() | date:'mediumDate' }}</span>
                   <span class="w-1 h-1 bg-gray-300 rounded-full"></span>
                   <span>{{ p.createdAt?.toDate() | date:'shortTime' }}</span>
                 </div>
               </div>
             </div>
             
             <span class="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">{{ p.type }}</span>
          </div>

          <!-- Title & Content -->
          <h1 class="text-3xl font-bold text-gray-900 mb-4">{{ p.title }}</h1>
          
          <!-- Content with Linkify Pipe -->
          <div 
             [innerHTML]="p.content | linkify" 
             class="text-gray-600 text-lg leading-relaxed mb-6 whitespace-pre-wrap">
          </div>

          <!-- MEDIA GRID -->
          <div *ngIf="p.mediaUrls?.length" class="mb-8 grid gap-2 rounded-xl overflow-hidden"
               [ngClass]="{
                  'grid-cols-1': p.mediaUrls!.length === 1,
                  'grid-cols-2': p.mediaUrls!.length === 2,
                  'grid-cols-3': p.mediaUrls!.length >= 3
               }">
            <div *ngFor="let url of p.mediaUrls; let i = index" 
                 (click)="openLightbox(i)"
                 class="relative aspect-video bg-black cursor-pointer hover:opacity-95 transition group">
                 
                 <img *ngIf="url.match(/\.(jpeg|jpg|gif|png)$/i)" [src]="url" class="w-full h-full object-cover">
                 <video *ngIf="url.match(/\.(mp4|webm)$/i)" [src]="url" class="w-full h-full object-cover"></video>
                 
                 <div *ngIf="url.match(/\.(mp3|wav)$/i)" class="w-full h-full flex items-center justify-center bg-gray-100 text-gray-500">
                    <i class="fas fa-music text-4xl"></i>
                 </div>

                 <!-- Hover Overlay -->
                 <div class="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                    <i class="fas fa-expand text-2xl"></i>
                 </div>
            </div>
          </div>

          <div class="h-px bg-gray-100 my-6"></div>

          <!-- Stats -->
          <div class="flex gap-6 text-gray-500 font-medium">
             <span class="flex items-center gap-2 text-red-500">
               <i class="fas fa-heart"></i> {{ p.likes }} Likes
             </span>
             <span class="flex items-center gap-2">
               <i class="far fa-comment"></i> {{ p.comments?.length || 0 }} Comments
             </span>
          </div>

        </div>

        <!-- Comments Section -->
        <div class="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
          <h3 class="font-bold text-gray-800 text-xl mb-6">Comments ({{ p.comments?.length || 0 }})</h3>

          <div class="mb-8 relative">
            <textarea 
              [(ngModel)]="newComment" 
              class="w-full border border-gray-200 rounded-xl p-4 pr-14 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 resize-none bg-gray-50 focus:bg-white transition"
              rows="3"
              placeholder="Share your thoughts..."></textarea>
            
            <button 
              (click)="submitComment()"
              class="absolute bottom-3 right-3 bg-emerald-500 text-white w-10 h-10 rounded-lg flex items-center justify-center hover:bg-emerald-600 transition shadow-sm disabled:opacity-50"
              [disabled]="!newComment.trim()">
              <i class="fas fa-paper-plane"></i>
            </button>
          </div>

          <div class="space-y-6">
            <div *ngFor="let comment of p.comments" class="flex gap-4">
               <div class="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-500 font-bold flex-shrink-0 uppercase">
                 {{ comment.authorName.charAt(0) }}
               </div>
               <div class="flex-1 bg-gray-50 p-4 rounded-2xl rounded-tl-none">
                 <div class="flex justify-between items-baseline mb-1">
                   <span class="font-bold text-gray-800">{{ comment.authorName }}</span>
                   <span class="text-xs text-gray-400">{{ comment.createdAt?.toDate() | date:'mediumDate' }}</span>
                 </div>
                 <p class="text-gray-600" [innerHTML]="comment.text | linkify"></p>
               </div>
            </div>

            <div *ngIf="!p.comments?.length" class="text-center py-8 text-gray-400 italic">
              No comments yet. Be the first to share your thoughts!
            </div>
          </div>

        </div>

      </div>

      <!-- LIGHTBOX MODAL -->
      <div *ngIf="lightboxOpen()" class="fixed inset-0 z-50 bg-black/95 flex items-center justify-center backdrop-blur-sm animate-fade-in" (click)="closeLightbox()">
        
        <!-- Close Button -->
        <button (click)="closeLightbox()" class="absolute top-6 right-6 text-white/50 hover:text-white text-4xl z-50 transition">
          <i class="fas fa-times"></i>
        </button>

        <!-- Navigation Buttons -->
        <button (click)="prevMedia($event)" class="absolute left-4 md:left-8 text-white/50 hover:text-white text-4xl p-4 z-50 transition">
          <i class="fas fa-chevron-left"></i>
        </button>
        
        <button (click)="nextMedia($event)" class="absolute right-4 md:right-8 text-white/50 hover:text-white text-4xl p-4 z-50 transition">
          <i class="fas fa-chevron-right"></i>
        </button>

        <!-- Active Media Content -->
        <div class="max-w-6xl max-h-[85vh] w-full flex items-center justify-center p-4" (click)="$event.stopPropagation()">
           <ng-container *ngIf="post()?.mediaUrls?.[activeIndex()] as activeUrl">
              
              <img *ngIf="activeUrl.match(/\.(jpeg|jpg|gif|png)$/i)" [src]="activeUrl" class="max-w-full max-h-[80vh] rounded shadow-2xl object-contain">
              
              <video *ngIf="activeUrl.match(/\.(mp4|webm)$/i)" [src]="activeUrl" controls autoplay class="max-w-full max-h-[80vh] rounded shadow-2xl"></video>
              
              <div *ngIf="activeUrl.match(/\.(mp3|wav)$/i)" class="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md text-center">
                 <div class="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl">
                   <i class="fas fa-music"></i>
                 </div>
                 <audio [src]="activeUrl" controls autoplay class="w-full"></audio>
              </div>

           </ng-container>
        </div>

        <!-- Pagination Counter -->
        <div class="absolute bottom-6 left-1/2 transform -translate-x-1/2 text-white/70 font-medium bg-black/50 px-4 py-1 rounded-full">
          {{ activeIndex() + 1 }} / {{ post()?.mediaUrls?.length }}
        </div>

      </div>

    </div>
  `
})
export class PostDetail implements OnInit {
  route = inject(ActivatedRoute);
  postService = inject(PostService);
  authService = inject(AuthService);

  post = signal<Post | undefined>(undefined);
  loading = signal(true);
  newComment = '';

  // LIGHTBOX STATE
  lightboxOpen = signal(false);
  activeIndex = signal(0);

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.fetchPost(id);
    }
  }

  fetchPost(id: string) {
    this.postService.getPost(id).subscribe(data => {
      this.post.set(data);
      this.loading.set(false);
    });
  }

  submitComment() {
    const currentPost = this.post();
    if (!this.newComment.trim() || !currentPost) return;

    this.authService.userProfile$.pipe(take(1)).subscribe(user => {
      if (!user) { alert('Please login to comment'); return; }

      const comment: Comment = {
        authorId: user.uid,
        authorName: user.displayName,
        text: this.newComment,
        createdAt: Timestamp.now()
      };

      const updatedPost = { 
        ...currentPost, 
        comments: [...(currentPost.comments || []), comment] 
      };
      this.post.set(updatedPost);

      this.postService.addComment(currentPost.id!, comment).then(() => {
        this.newComment = '';
      });
    });
  }

  // --- LIGHTBOX LOGIC ---

  openLightbox(index: number) {
    this.activeIndex.set(index);
    this.lightboxOpen.set(true);
    document.body.style.overflow = 'hidden'; // Lock scroll
  }

  closeLightbox() {
    this.lightboxOpen.set(false);
    document.body.style.overflow = ''; // Unlock scroll
  }

  nextMedia(e?: Event) {
    e?.stopPropagation();
    const total = this.post()?.mediaUrls?.length || 0;
    this.activeIndex.update(i => (i + 1) % total);
  }

  prevMedia(e?: Event) {
    e?.stopPropagation();
    const total = this.post()?.mediaUrls?.length || 0;
    this.activeIndex.update(i => (i - 1 + total) % total);
  }

  // Keyboard navigation support
  @HostListener('window:keydown', ['$event'])
  handleKeyDown(event: KeyboardEvent) {
    if (!this.lightboxOpen()) return;
    if (event.key === 'Escape') this.closeLightbox();
    if (event.key === 'ArrowRight') this.nextMedia();
    if (event.key === 'ArrowLeft') this.prevMedia();
  }
}