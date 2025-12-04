import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, of, switchMap } from 'rxjs';

// Firebase Imports
import { 
  Auth, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  updateProfile, 
  deleteUser, 
  GoogleAuthProvider, 
  signInWithPopup, 
  sendPasswordResetEmail, 
  user 
} from '@angular/fire/auth';

import { 
  Firestore, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  deleteDoc 
} from '@angular/fire/firestore';

import { UserProfile } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private router = inject(Router);

  get currentUser() {
    return this.auth.currentUser;
  }

  // 1. Raw Auth State (Is the user logged in?)
  private authUser$ = user(this.auth);

  // 2. Smart Profile Stream (Auth + Database Data)
  // This is what your UI subscribes to.
  userProfile$: Observable<UserProfile | null | undefined> = this.authUser$.pipe(
    switchMap(user => {
      if (user) {
        return this.getUserData(user.uid);
      } else {
        return of(null);
      }
    })
  );

  // --- REGISTER ---
  async register(email: string, pass: string, name: string) {
    try {
      const credential = await createUserWithEmailAndPassword(this.auth, email, pass);
      
      if (credential.user) {
        // Update Display Name in Auth
        await updateProfile(credential.user, { displayName: name });

        // Create Database Document
        const newProfile: UserProfile = {
          uid: credential.user.uid,
          email: email,
          displayName: name,
          role: 'user',
          bio: 'I am new to EcoSphere!',
          ecoPoints: 0,
          createdAt: new Date()
        };
        
        await setDoc(doc(this.firestore, 'users', credential.user.uid), newProfile);
        
        alert('Account created successfully! Welcome ' + name);
        this.router.navigate(['/feed']);
      }
    } catch (err: any) {
      alert('Registration Error: ' + err.message);
    }
  }

  // --- LOGIN ---
  async login(email: string, pass: string) {
    try {
      await signInWithEmailAndPassword(this.auth, email, pass);
      this.router.navigate(['/feed']);
    } catch (err: any) {
      alert('Login Failed: ' + err.message);
    }
  }

  // --- GOOGLE LOGIN ---
  async loginWithGoogle() {
    try {
      const provider = new GoogleAuthProvider();
      const credential = await signInWithPopup(this.auth, provider);
      
      const userRef = doc(this.firestore, 'users', credential.user.uid);
      const userSnap = await getDoc(userRef);

      // If first time user, create profile
      if (!userSnap.exists()) {
        const newProfile: UserProfile = {
          uid: credential.user.uid,
          email: credential.user.email || '',
          displayName: credential.user.displayName || 'User',
          role: 'user',
          bio: 'I am new to EcoSphere!',
          ecoPoints: 0,
          createdAt: new Date()
        };
        await setDoc(userRef, newProfile);
      }
      this.router.navigate(['/feed']);
    } catch (err: any) {
      alert('Google Login Error: ' + err.message);
    }
  }

  // --- LOGOUT ---
  async logout() {
    await signOut(this.auth);
    this.router.navigate(['/login']);
  }

  // --- PASSWORD RESET ---
  async resetPassword(email: string) {
    try {
      await sendPasswordResetEmail(this.auth, email);
      alert('Password reset email sent! Check your inbox.');
    } catch (err: any) {
      alert('Error: ' + err.message);
    }
  }

  // --- HELPER: Get Firestore Data ---
  private getUserData(uid: string): Observable<UserProfile | undefined> {
    const docRef = doc(this.firestore, 'users', uid);
    return new Observable(observer => {
        getDoc(docRef).then(snap => {
            observer.next(snap.data() as UserProfile);
        });
    });
  }

  // --- UPDATE PROFILE ---
  async updateProfile(uid: string, data: Partial<UserProfile>) {
    try {
      const docRef = doc(this.firestore, 'users', uid);
      await updateDoc(docRef, data);
      alert('Profile updated successfully!');
    } catch (err: any) {
      alert('Update failed: ' + err.message);
    }
  }

  // --- DELETE ACCOUNT ---
  async deleteAccount() {
    const user = this.auth.currentUser;
    if (user) {
      if(confirm('Are you sure you want to delete your account? This cannot be undone.')) {
        try {
          // 1. Delete Database Record
          await deleteDoc(doc(this.firestore, 'users', user.uid));
          // 2. Delete Auth Account
          await deleteUser(user);
          
          alert('Account deleted.');
          this.router.navigate(['/login']);
        } catch (err: any) {
          alert('Error deleting account (Try logging in again first): ' + err.message);
        }
      }
    }
  }
}