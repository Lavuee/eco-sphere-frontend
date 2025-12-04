import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './register.html'
})
export class Register {
  auth = inject(AuthService);
  name = ''; email = ''; password = '';

  onSubmit() {
    if(this.password.length < 6) {
        alert("Password must be at least 6 characters");
        return;
    }
    this.auth.register(this.email, this.password, this.name);
  }
}