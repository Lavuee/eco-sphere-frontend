import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './register.html'

})
export class Register {
  authService = inject(AuthService);
  
  name = '';
  email = '';
  password = '';

  onRegister() {
    console.log('Button Clicked!'); // <--- CHECK IF YOU SEE THIS
    console.log('Data:', this.email, this.password, this.name);

    if (this.name && this.email && this.password) {
      console.log('Sending to Firebase...');
      this.authService.register(this.email, this.password, this.name)
        .then(() => console.log('Success!'))
        .catch(err => console.error('Firebase Error:', err));
    } else {
      alert('Please fill in all fields');
    }
  }
}