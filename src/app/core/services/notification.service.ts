import { Injectable, inject } from '@angular/core';
import { 
  Firestore, 
  collection, 
  addDoc, 
  collectionData, 
  query, 
  where, 
  orderBy, 
  Timestamp, 
  doc, 
  updateDoc,
  getDocs 
} from '@angular/fire/firestore';
import { Observable, from, map } from 'rxjs';

export interface AppNotification {
  id?: string;
  userId: string;      // Recipient
  message: string;
  type: 'success' | 'error' | 'info';
  link?: string;       // <--- NEW: Where to go when clicked
  read: boolean;
  createdAt: any;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private firestore = inject(Firestore);
  private collection = collection(this.firestore, 'notifications');

  // Updated send() method to accept a link
  async send(userId: string, message: string, type: 'success' | 'error' | 'info', link?: string) {
    return addDoc(this.collection, {
      userId,
      message,
      type,
      link: link || null, // Store null if no link provided
      read: false,
      createdAt: Timestamp.now()
    });
  }

  getUserNotifications(userId: string): Observable<AppNotification[]> {
    const q = query(
      this.collection, 
      where('userId', '==', userId), 
      orderBy('createdAt', 'desc')
    );

  
    
    return from(getDocs(q)).pipe(
      map(snapshot => snapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data() 
      } as AppNotification)))
    );
  }

  

  // NEW: Get Real-time Unread Count
  getUnreadCount(userId: string): Observable<number> {
    const q = query(
      this.collection, 
      where('userId', '==', userId), 
      where('read', '==', false)
    );
    // collectionData emits every time the data changes
    return collectionData(q).pipe(map(list => list.length));
  }
  

  markAsRead(id: string) {
    const ref = doc(this.firestore, 'notifications', id);
    return updateDoc(ref, { read: true });
  }
}