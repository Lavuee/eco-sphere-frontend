import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http'; // <--- Import HttpClient
import { 
  Firestore, 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  where, 
  doc, 
  updateDoc, 
  arrayUnion, 
  Timestamp, 
  getDocs 
} from '@angular/fire/firestore';
import { Observable, from, map, BehaviorSubject, switchMap } from 'rxjs';

export interface EcoEvent {
  id?: string;
  title: string;
  category: string;
  date: string;
  time: string;
  location: string;
  description: string;
  attendeeIds: string[];
  maxAttendees?: number;
  imageUrl?: string; // <--- NEW: Event Image Field
  status: 'pending' | 'approved' | 'rejected';
  createdAt: any;
  authorId: string;
  authorName: string;
}

@Injectable({ providedIn: 'root' })
export class EventService {
  private http = inject(HttpClient); // <--- Inject HTTP
  private firestore = inject(Firestore);
  private eventsCollection = collection(this.firestore, 'events');

  // TRIGGER: Triggers a refresh whenever data changes
  private refresh$ = new BehaviorSubject<void>(undefined);

  // 1. Get Approved Events
  getApprovedEvents(): Observable<EcoEvent[]> {
    const q = query(
      this.eventsCollection, 
      where('status', '==', 'approved'), 
      orderBy('date', 'asc')
    );
    return from(getDocs(q)).pipe(
      map(snapshot => snapshot.docs.map(doc => {
        const data = doc.data();
        // Date Conversion Logic
        let formattedDate = data['date'];
        if (data['date'] && typeof data['date'].toDate === 'function') {
           formattedDate = data['date'].toDate();
        }
        return { 
          id: doc.id, 
          ...data,
          date: formattedDate,
          attendeeIds: data['attendeeIds'] || []
        } as EcoEvent;
      }))
    );
  }

  // 2. Get Pending Events (Linked to Refresh Trigger)
  getPendingEvents(): Observable<EcoEvent[]> {
    return this.refresh$.pipe(
      switchMap(() => {
        const q = query(
          this.eventsCollection, 
          where('status', '==', 'pending'), 
          orderBy('createdAt', 'desc')
        );
        return from(getDocs(q)).pipe(
          map(snapshot => snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as EcoEvent)))
        );
      })
    );
  }

  // 3. Request Event (Triggers refresh)
  async requestEvent(event: EcoEvent) {
    const res = await addDoc(this.eventsCollection, { 
      ...event, 
      status: 'pending', 
      createdAt: Timestamp.now(),
      attendeeIds: [] 
    });
    this.refresh$.next(); // <--- Update subscribers
    return res;
  }

  // 4. Update Status (Triggers refresh)
  async updateStatus(id: string, status: 'approved' | 'rejected') {
    const ref = doc(this.firestore, 'events', id);
    await updateDoc(ref, { status });
    this.refresh$.next(); // <--- Update subscribers
  }

  // 5. Join Event
  async joinEvent(eventId: string, userId: string) {
    const ref = doc(this.firestore, 'events', eventId);
    return updateDoc(ref, {
      attendeeIds: arrayUnion(userId)
    });
  }

  // 6. NEW: Upload Image (Connects to your Node.js backend)
  uploadImage(file: File): Observable<{ url: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ url: string }>('http://localhost:3000/api/upload', formData);
  }
}