import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { EventService, EcoEvent } from '../../core/services/event.service';
import { AuthService } from '../../core/auth/auth.service';
import { take } from 'rxjs';

@Component({
  selector: 'app-request-event',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './request-event.html'
})
export class RequestEvent {
  eventService = inject(EventService);
  authService = inject(AuthService);
  router = inject(Router);
  
  isSubmitting = signal(false);
  
  // Modal State
  showSuccessModal = signal(false);

  // Image State
  selectedFile: File | null = null;
  previewUrl = signal<string | null>(null);
  
  event = {
    title: '',
    description: '',
    category: 'Other',
    datetime: '',
    location: '',
    maxAttendees: null as number | null
  };

  // --- IMAGE HANDLING ---
  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.selectedFile = file;
      const reader = new FileReader();
      reader.onload = (e: any) => this.previewUrl.set(e.target.result);
      reader.readAsDataURL(file);
    }
  }

  removeImage() {
    this.selectedFile = null;
    this.previewUrl.set(null);
  }

  // --- SUBMISSION LOGIC ---
  submitEvent() {
    if (!this.event.title || !this.event.datetime || !this.event.location || !this.event.description) {
      alert('Please fill in all required fields marked with *');
      return;
    }
    
    this.isSubmitting.set(true);

    this.authService.userProfile$.pipe(take(1)).subscribe(async user => {
      if (!user) {
        alert('You must be logged in.');
        this.isSubmitting.set(false);
        return;
      }

      let imageUrl = '';

      // 1. Upload Image if selected
      if (this.selectedFile) {
        try {
          const res = await new Promise<{url: string}>((resolve, reject) => {
            this.eventService.uploadImage(this.selectedFile!).subscribe({
              next: (data) => resolve(data),
              error: (err) => reject(err)
            });
          });
          imageUrl = res.url;
        } catch (err) {
          console.error('Upload failed', err);
          alert('Failed to upload image. Please try again.');
          this.isSubmitting.set(false);
          return;
        }
      }

      // 2. Create Event Object
      const newEvent: EcoEvent = {
        title: this.event.title,
        description: this.event.description,
        category: this.event.category,
        date: this.event.datetime.split('T')[0], 
        time: this.event.datetime.split('T')[1], 
        location: this.event.location,
        attendeeIds: [],
        
        maxAttendees: this.event.maxAttendees || 0, // 0 means unlimited
        authorName: user.displayName || 'EcoSphere Member', 
        imageUrl: imageUrl, // <--- Save the uploaded URL
        
        status: 'pending',
        authorId: user.uid,
        createdAt: null 
      };

      // 3. Save to Firestore
      this.eventService.requestEvent(newEvent).then(() => {
        // Show Modal (Success)
        this.showSuccessModal.set(true);
        this.isSubmitting.set(false);
      }).catch(err => {
        console.error(err);
        alert('Error: ' + err.message);
        this.isSubmitting.set(false);
      });
    });
  }

  closeModal() {
    this.showSuccessModal.set(false);
    this.router.navigate(['/events']);
  }

  cancel() {
    this.router.navigate(['/events']);
  }
}