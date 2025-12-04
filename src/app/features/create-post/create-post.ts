import { Component, signal, inject, computed } from '@angular/core'; // <--- Import computed
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PostService, Post } from '../../core/services/post.service';
import { AuthService } from '../../core/auth/auth.service';
import { Timestamp } from '@angular/fire/firestore';
import { take, lastValueFrom } from 'rxjs'; // <--- Import lastValueFrom for cleaner Promises

@Component({
  selector: 'app-create-post',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './create-post.html'
})
export class CreatePost {
  private postService = inject(PostService);
  private authService = inject(AuthService);
  private router = inject(Router);

  // Form State
  post = { type: 'Tip' as const, title: '', content: '' };
  tags = signal<string[]>([]);
  isSubmitting = signal(false);
  uploadProgress = signal<string>(''); // <--- New: Show "Uploading 1 of 3..."
  
  showSuccessModal = signal(false);

  // Media State
  tempFiles: File[] = [];
  previews = signal<string[]>([]);

  // 1. CALCULATE TOTAL SIZE (Computed Signal)
  totalSizeMB = computed(() => {
    // Re-trigger calculation whenever previews change (files changed)
    this.previews(); 
    const totalBytes = this.tempFiles.reduce((acc, file) => acc + file.size, 0);
    return (totalBytes / (1024 * 1024)).toFixed(2); // Convert to MB
  });

  // --- MEDIA LOGIC ---
  onFilesSelected(event: any) {
    const files = Array.from(event.target.files) as File[];
    this.tempFiles.push(...files);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e: any) => this.previews.update(prev => [...prev, e.target.result]);
      reader.readAsDataURL(file);
    });
  }

  isImage(file: File) { return file.type.startsWith('image'); }

  removeFile(index: number) {
    this.tempFiles.splice(index, 1);
    this.previews.update(prev => prev.filter((_, i) => i !== index));
  }

  // --- TAG LOGIC ---
  addTag(input: HTMLInputElement) {
    const value = input.value.trim().replace(/^#/, '');
    if (value && !this.tags().includes(value)) {
      this.tags.update(t => [...t, value]);
      input.value = '';
    }
  }

  removeTag(t: string) {
    this.tags.update(tags => tags.filter(tag => tag !== t));
  }

  // --- SUBMIT LOGIC (Updated for Sequential Upload) ---
  async submitPost() {
    if (!this.post.title || (!this.post.content && this.tempFiles.length === 0)) {
      alert('Please add a Title and some Content (or Media).');
      return;
    }

    // Safety Check: GitHub API limit is strict (keep under 50MB total to be safe)
    if (parseFloat(this.totalSizeMB()) > 50) {
      alert('Total file size too large! Please keep it under 50MB.');
      return;
    }

    this.isSubmitting.set(true);

    this.authService.userProfile$.pipe(take(1)).subscribe(async user => {
      if (!user) {
        alert('Please login');
        this.isSubmitting.set(false);
        return;
      }

      let mediaUrls: string[] = [];

      // 🚀 FIXED: Upload One-by-One to prevent server crash
      if (this.tempFiles.length > 0) {
        try {
          let count = 1;
          for (const file of this.tempFiles) {
            // Update UI with progress
            this.uploadProgress.set(`Uploading file ${count} of ${this.tempFiles.length}...`);
            
            // Wait for this upload to finish before starting the next one
            const response = await lastValueFrom(this.postService.uploadFile(file));
            mediaUrls.push(response.url);
            count++;
          }
        } catch (err) {
          console.error('Upload Error:', err);
          alert('Failed to upload media. Please try again.');
          this.isSubmitting.set(false);
          this.uploadProgress.set('');
          return;
        }
      }

      this.uploadProgress.set('Saving post...');

      const newPost: Post = {
        ...this.post,
        tags: this.tags(),
        authorId: user.uid,
        authorName: user.displayName,
        createdAt: Timestamp.now(),
        likes: 0,
        status: 'pending',
        mediaUrls: mediaUrls,
        mediaType: mediaUrls.length > 0 ? 'mixed' : null as any
      };

      try {
        await this.postService.addPost(newPost);
        this.showSuccessModal.set(true);
      } catch (err: any) {
        console.error("Firestore Error:", err);
        alert('Error saving post: ' + err.message);
      } finally {
        this.isSubmitting.set(false);
        this.uploadProgress.set('');
      }
    });
  }

  closeModal() {
    this.showSuccessModal.set(false);
    this.router.navigate(['/feed']);
  }
}