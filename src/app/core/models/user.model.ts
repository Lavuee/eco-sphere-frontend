export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  bio?: string;
  role: 'user' | 'admin';
  ecoPoints?: number;
  createdAt: any;
}