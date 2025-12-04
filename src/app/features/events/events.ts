import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router'; 
import { EventService, EcoEvent } from '../../core/services/event.service';
import { AuthService } from '../../core/auth/auth.service';
import { take } from 'rxjs';

@Component({
  selector: 'app-events',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './events.html'
})
export class Events implements OnInit {
  private router = inject(Router);
  private eventService = inject(EventService);
  public authService = inject(AuthService);
  
  events = signal<EcoEvent[]>([]);
  loading = signal(true);
  joiningId = signal<string | null>(null);
  
  // Modal State
  showSuccessModal = signal(false); // <--- NEW

  activeFilter = signal('All Events');
  filters = ['All Events', 'Cleanup', 'Workshop', 'Awareness', 'Recycling'];

  // ... (Keep filteredEvents, upcomingEvents, pastEvents computed signals EXACTLY as they are) ...
  filteredEvents = computed(() => {
    const filter = this.activeFilter();
    const allEvents = this.events();
    if (filter === 'All Events') return allEvents;
    return allEvents.filter(e => e.category === filter);
  });

  upcomingEvents = computed(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return this.filteredEvents().filter(e => new Date(e.date) >= today);
  });

  pastEvents = computed(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return this.filteredEvents().filter(e => new Date(e.date) < today);
  });

  ngOnInit() {
    this.loadEvents();
  }

  loadEvents() {
    this.loading.set(true);
    this.eventService.getApprovedEvents().subscribe({
      next: (data) => {
        this.events.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error(err);
        this.loading.set(false);
      }
    });
  }

  goToRequestPage() {
    this.router.navigate(['/request-event']);
  }

  joinEvent(event: EcoEvent) {
    this.joiningId.set(event.id!);

    this.authService.userProfile$.pipe(take(1)).subscribe(user => {
      if (!user) {
        alert('Please login to join events.');
        this.joiningId.set(null);
        return;
      }

      if (event.attendeeIds?.includes(user.uid)) {
        alert('You have already joined this event!');
        this.joiningId.set(null);
        return;
      }

      if (event.maxAttendees && event.maxAttendees > 0 && (event.attendeeIds?.length || 0) >= event.maxAttendees) {
        alert('Sorry, this event is full!');
        this.joiningId.set(null);
        return;
      }

      this.eventService.joinEvent(event.id!, user.uid).then(() => {
        // Optimistic update
        this.events.update(list => list.map(e => {
          if (e.id === event.id) {
            return { ...e, attendeeIds: [...(e.attendeeIds || []), user.uid] };
          }
          return e;
        }));
        this.joiningId.set(null);
        
        // SHOW MODAL INSTEAD OF ALERT
        this.showSuccessModal.set(true); 

      }).catch(err => {
        alert('Error: ' + err);
        this.joiningId.set(null);
      });
    });
  }

  closeModal() {
    this.showSuccessModal.set(false);
  }
}