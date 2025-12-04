import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router'; // <--- Essential for Sign Up link
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink], // <--- Added RouterLink here
  templateUrl: './login.html'
})
export class Login {
  authService = inject(AuthService);
  
  email = '';
  password = '';

  onLogin() {
    this.authService.login(this.email, this.password);
  }

  onGoogleLogin() {
    this.authService.loginWithGoogle();
  }

  onForgotPassword() {
    if (!this.email) {
      alert('Please enter your email address in the box above first.');
      return;
    }
    this.authService.resetPassword(this.email);
  }
}