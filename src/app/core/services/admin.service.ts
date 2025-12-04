import { Injectable, inject } from '@angular/core';
import { 
  Firestore, 
  collection, 
  doc, 
  updateDoc, 
  getCountFromServer, 
  query, 
  getDocs,
  where 
} from '@angular/fire/firestore';
import { Observable, from, map, BehaviorSubject } from 'rxjs';
import { UserProfile } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private firestore = inject(Firestore);

  // --- STATE MANAGEMENT (New) ---
  // 1. Create a BehaviorSubject to hold the current count state
  private _pendingCount = new BehaviorSubject<number>(0);
  
  // 2. Expose it as an Observable ($) for the Sidebar to subscribe to
  public adminPendingCount$ = this._pendingCount.asObservable();

  constructor() {
    // Initialize the count when the service starts
    this.refreshPendingCount();
  }

  // --- 1. GET ALL USERS (Existing) ---
  getAllUsers(): Observable<UserProfile[]> {
    const usersRef = collection(this.firestore, 'users');
    
    // We use getDocs (Promise) and convert it to Observable
    return from(getDocs(usersRef)).pipe(
      map(snapshot => {
        return snapshot.docs.map(doc => ({
          uid: doc.id,
          ...doc.data()
        } as UserProfile));
      })
    );
  }

  // --- 2. MANAGE USER (Existing) ---
  toggleUserStatus(uid: string, isActive: boolean) {
    const userRef = doc(this.firestore, 'users', uid);
    return updateDoc(userRef, { 
      status: isActive ? 'active' : 'banned' 
    });
  }

  // --- 3. GET DASHBOARD ANALYTICS (Existing) ---
  async getDashboardStats() {
    try {
      const usersQuery = query(collection(this.firestore, 'users'));
      const postsQuery = query(collection(this.firestore, 'posts'));
      const eventsQuery = query(collection(this.firestore, 'events'));

      const [userSnap, postSnap, eventSnap] = await Promise.all([
        getCountFromServer(usersQuery),
        getCountFromServer(postsQuery),
        getCountFromServer(eventsQuery)
      ]);

      return {
        users: userSnap.data().count,
        posts: postSnap.data().count,
        events: eventSnap.data().count
      };
    } catch (error) {
      console.error("Analytics Error:", error);
      return { users: 0, posts: 0, events: 0 };
    }
  }

  // --- 4. PENDING COUNT LOGIC (New) ---
  async refreshPendingCount() {
    try {
      const q = query(
        collection(this.firestore, 'posts'), 
        where('status', '==', 'pending')
      );
      const snapshot = await getCountFromServer(q);
      const count = snapshot.data().count;
      
      // Update the global state
      this._pendingCount.next(count); 
    } catch (error) {
      console.error('Error fetching pending count:', error);
    }
  }

  // --- 5. APPROVE / REJECT POST (New) ---
  async approvePost(postId: string) {
    const postRef = doc(this.firestore, 'posts', postId);
    
    // 1. Update Firebase
    await updateDoc(postRef, {
      status: 'approved',
      approvedAt: new Date()
    });

    // 2. INSTANTLY update the counter locally
    const currentCount = this._pendingCount.value;
    const newCount = currentCount > 0 ? currentCount - 1 : 0;
    
    this._pendingCount.next(newCount);
  }

  async rejectPost(postId: string) {
    const postRef = doc(this.firestore, 'posts', postId);
    
    // 1. Update Firebase
    await updateDoc(postRef, { status: 'rejected' });

    // 2. INSTANTLY update the counter locally
    const currentCount = this._pendingCount.value;
    const newCount = currentCount > 0 ? currentCount - 1 : 0;
    
    this._pendingCount.next(newCount);
  }
}