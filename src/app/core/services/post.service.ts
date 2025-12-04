import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { 
  Firestore, 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  where, 
  doc, 
  updateDoc, 
  deleteDoc, 
  getDocs,
  arrayUnion,
  arrayRemove,
  increment,
  Timestamp,
  getDoc
} from '@angular/fire/firestore';
import { Observable, from, map, BehaviorSubject, switchMap } from 'rxjs';

export interface Comment {
  id?: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: any;
}

export interface Post {
  id?: string;
  title: string;
  content: string;
  type: 'Tip' | 'Article' | 'Idea';
  tags: string[];
  authorId: string;
  authorName: string;
  createdAt: any;
  likes: number;
  likedBy?: string[]; // Array of User IDs who liked
  savedBy?: string[]; // Array of User IDs who saved
  comments?: Comment[]; // Array of comment objects
  status: 'pending' | 'approved' | 'rejected';
  mediaUrls?: string[]; // Array of image/video URLs
  mediaType?: 'image' | 'video' | 'audio' | 'mixed';
}

@Injectable({ providedIn: 'root' })
export class PostService {
  private http = inject(HttpClient);
  private firestore = inject(Firestore);
  private postsCollection = collection(this.firestore, 'posts');

  // TRIGGER: Triggers a refresh whenever data changes (Added)
  private refresh$ = new BehaviorSubject<void>(undefined);

  // 1. Get Approved Posts
  getApprovedPosts(): Observable<Post[]> {
    const q = query(
      this.postsCollection, 
      where('status', '==', 'approved'), 
      orderBy('createdAt', 'desc')
    );
    return from(getDocs(q)).pipe(
      map(snapshot => snapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data(),
        likedBy: doc.data()['likedBy'] || [],
        savedBy: doc.data()['savedBy'] || [],
        comments: doc.data()['comments'] || []
      } as Post)))
    );
  }

  // 2. Get Pending Posts (Linked to Refresh Trigger)
  getPendingPosts(): Observable<Post[]> {
    return this.refresh$.pipe(
      switchMap(() => {
        const q = query(
          this.postsCollection, 
          where('status', '==', 'pending'), 
          orderBy('createdAt', 'desc')
        );
        return from(getDocs(q)).pipe(
          map(snapshot => snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Post)))
        );
      })
    );
  }

  // 3. Create Post (Now triggers refresh)
  async addPost(post: Post) {
    const res = await addDoc(this.postsCollection, post);
    this.refresh$.next(); // <--- Update subscribers
    return res;
  }

  // 4. Update Status (Now triggers refresh)
  async updateStatus(id: string, status: 'approved' | 'rejected') {
    const postRef = doc(this.firestore, 'posts', id);
    await updateDoc(postRef, { status });
    this.refresh$.next(); // <--- Update subscribers
  }

  // --- INTERACTION FEATURES ---

  // 5. Toggle Like
  async toggleLike(postId: string, userId: string) {
    const postRef = doc(this.firestore, 'posts', postId);
    const snap = await getDoc(postRef);
    const data = snap.data() as Post;
    
    if (data.likedBy?.includes(userId)) {
      // Unlike
      return updateDoc(postRef, {
        likes: increment(-1),
        likedBy: arrayRemove(userId)
      });
    } else {
      // Like
      return updateDoc(postRef, {
        likes: increment(1),
        likedBy: arrayUnion(userId)
      });
    }
  }

  // 6. Toggle Save/Bookmark
  async toggleSave(postId: string, userId: string) {
    const postRef = doc(this.firestore, 'posts', postId);
    const snap = await getDoc(postRef);
    const data = snap.data() as Post;

    if (data.savedBy?.includes(userId)) {
      return updateDoc(postRef, { savedBy: arrayRemove(userId) });
    } else {
      return updateDoc(postRef, { savedBy: arrayUnion(userId) });
    }
  }

  // 7. Add Comment
  addComment(postId: string, comment: Comment) {
    const postRef = doc(this.firestore, 'posts', postId);
    return updateDoc(postRef, {
      comments: arrayUnion(comment)
    });
  }

  getPost(id: string): Observable<Post | undefined> {
    const docRef = doc(this.firestore, 'posts', id);
    return from(getDoc(docRef)).pipe(
      map(snap => {
        if (snap.exists()) {
          const data = snap.data();
          return { 
            id: snap.id, 
            ...data,
            likedBy: data['likedBy'] || [],
            savedBy: data['savedBy'] || [],
            comments: data['comments'] || []
          } as Post;
        }
        return undefined;
      })
    );
  }

  // Upload File to Node Server
  uploadFile(file: File): Observable<{ url: string, type: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ url: string, type: string }>('http://localhost:3000/api/upload', formData);
  }
}