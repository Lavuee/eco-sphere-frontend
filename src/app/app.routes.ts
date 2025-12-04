import { Routes } from '@angular/router';
import { MainLayout } from './layout/main-layout/main-layout';
import { Feed } from './features/feed/feed';
import { Events } from './features/events/events';
import { CreatePost } from './features/create-post/create-post';
import { Notifications } from './features/notifications/notifications';
import { Profile } from './features/profile/profile';
import { Login } from './features/auth/login/login';
import { Register } from './features/auth/register/register';
import { EditProfile } from './features/profile/edit-profile/edit-profile';
import { RequestEvent } from './features/events/request-event';
import { WasteGuide } from './features/waste-guide/waste-guide';

// Admin Imports
import { Dashboard } from './features/admin/dashboard/dashboard';
import { Analytics } from './features/admin/analytics/analytics';
import { Users } from './features/admin/users/users';

// Guards
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';
import { PostDetail } from './features/feed/post-detail/post-detail';

export const routes: Routes = [
  // --- PUBLIC ROUTES (Accessible to everyone) ---
  { path: 'login', component: Login },
  { path: 'register', component: Register},
  
  // --- PROTECTED SHELL (Requires Login) ---
  { 
    path: '', 
    component: MainLayout,
    canActivate: [authGuard], // <--- THIS PROTECTS THE WHOLE SITE
    children: [
      { path: '', redirectTo: 'feed', pathMatch: 'full' },
      
      // All these are now private because the parent is private
      { path: 'feed', component: Feed },
      { path: 'feed/:id', component: PostDetail },
      { path: 'events', component: Events },
      { path: 'waste-guide', component: WasteGuide },
      { path: 'create', component: CreatePost },
      { path: 'notifications', component: Notifications},
      { path: 'profile', component: Profile },
      { path: 'profile/edit', component: EditProfile },
      { path: 'request-event', component: RequestEvent},
      
      // Admin still needs extra protection
      { path: 'admin', component: Dashboard, canActivate: [adminGuard] },
      { path: 'admin/analytics', component: Analytics, canActivate: [adminGuard] },
      { path: 'admin/users', component: Users, canActivate: [adminGuard] },
    ]
  },
  
  // Redirect unknown paths to feed (which will then redirect to login if needed)
  { path: '**', redirectTo: 'feed' }
];