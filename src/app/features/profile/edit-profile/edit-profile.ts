import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { UserProfile } from '../../../core/models/user.model';
import { take } from 'rxjs';

@Component({
  selector: 'app-edit-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './edit-profile.html'
})
export class EditProfile implements OnInit {
  auth = inject(AuthService);
  router = inject(Router);
  
  formData: Partial<UserProfile> | null = null;
  userId = '';

  ngOnInit() {
    // Load current data into form
    this.auth.userProfile$.pipe(take(1)).subscribe(user => {
      if (user) {
        this.userId = user.uid;
        this.formData = { 
          displayName: user.displayName, 
          bio: user.bio || '' 
        };
      }
    });
  }

  save() {
    if (this.userId && this.formData) {
      this.auth.updateProfile(this.userId, this.formData).then(() => {
        this.router.navigate(['/profile']);
      });
    }
  }

  cancel() {
    this.router.navigate(['/profile']);
  }
}