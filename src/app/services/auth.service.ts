import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { catchError, tap, timeout } from 'rxjs/operators';
import { Preferences } from '@capacitor/preferences';
import { FcmService } from './fcm.service';
import { Router } from '@angular/router';

interface LoginRequest {
  username: string;
  password: string;
}

interface LoginResponse {
  status: boolean;
  message: string;
  user?: {
    id: number;
    username: string;
    email?: string;
    name?: string;
    city?: string;
  };
  token?: string;
}

interface User {
  id: number;
  username: string;
  email?: string;
  name?: string;
  city?: string;
  [key: string]: any;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private fcmService = inject(FcmService);
  private router = inject(Router);
  
  private apiUrl = 'https://sales.ekarigar.com/backend';
  
  // Token and user state
  private tokenSubject = new BehaviorSubject<string | null>(null);
  public token$ = this.tokenSubject.asObservable();
  
  private userSubject = new BehaviorSubject<User | null>(null);
  public user$ = this.userSubject.asObservable();
  
  // Alias for compatibility
  public currentUser$ = this.user$;
  
  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);
  public isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  constructor() {
    this.initializeAuth();
  }

  // Initialize auth on app startup
  private async initializeAuth() {
    try {
      const token = await this.getToken();
      const user = await this.getUserData();
      
      if (token && user && !this.isTokenExpired(token)) {
        this.tokenSubject.next(token);
        this.userSubject.next(user);
        this.isAuthenticatedSubject.next(true);
        console.log('✅ Auth initialized - User logged in');
      } else {
        console.log('⚠️ No valid auth found');
        await this.clearAuth();
      }
    } catch (error) {
      console.error('❌ Error initializing auth:', error);
      await this.clearAuth();
    }
  }

  // ✅ Login method
  login(username: string, password: string): Observable<LoginResponse> {
    console.log('🔐 Attempting login for:', username);
    
    const headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });

    const body: LoginRequest = { username, password };

    return this.http.post<LoginResponse>(
      `${this.apiUrl}/api/app-login`,
      body,
      { headers }
    ).pipe(
      timeout(15000), // 15 second timeout
      tap(async (response) => {
        console.log('📬 Login response:', response);
        
        if (response.status && response.token && response.user) {
          console.log('✅ Login successful');
          
          // Store token
          await Preferences.set({
            key: 'authToken',
            value: response.token
          });
          
          // Store user data
          await Preferences.set({
            key: 'userData',
            value: JSON.stringify(response.user)
          });
          
          // Update BehaviorSubjects
          this.tokenSubject.next(response.token);
          this.userSubject.next(response.user);
          this.isAuthenticatedSubject.next(true);

          // Initialize FCM
          try {
            await this.fcmService.initializePushNotifications(response.user.id);
          } catch (fcmError) {
            console.warn('⚠️ FCM initialization failed:', fcmError);
          }
          
          console.log('💾 Token and user data stored');
        } else {
          console.warn('⚠️ Login response status is false');
        }
      }),
      catchError((error) => {
        console.error('🔥 Login error:', error);
        console.error('Error details:', {
          status: error.status,
          statusText: error.statusText,
          url: error.url,
          message: error.message
        });
        return throwError(() => error);
      })
    );
  }

  // Logout method
  async logout(): Promise<void> {
    console.log('🚪 Logging out...');
    await this.clearAuth();
    this.router.navigate(['/login'], { replaceUrl: true });
  }

  // Clear all auth data
  private async clearAuth(): Promise<void> {
    try {
      await Preferences.remove({ key: 'authToken' });
      await Preferences.remove({ key: 'userData' });
      
      this.tokenSubject.next(null);
      this.userSubject.next(null);
      this.isAuthenticatedSubject.next(false);
    } catch (error) {
      console.error('Error clearing auth:', error);
    }
  }

  // Get token from storage
  async getToken(): Promise<string | null> {
    try {
      // Check memory first
      const tokenInMemory = this.tokenSubject.value;
      if (tokenInMemory) {
        return tokenInMemory;
      }

      // Check Preferences
      const result = await Preferences.get({ key: 'authToken' });
      if (result.value) {
        this.tokenSubject.next(result.value);
        return result.value;
      }
      
      return null;
    } catch (error) {
      console.error('Error getting token:', error);
      return null;
    }
  }

  // Get token synchronously (for interceptor)
  getTokenSync(): string | null {
    return this.tokenSubject.value;
  }

  // Get user data
  async getUserData(): Promise<User | null> {
    try {
      // Check memory first
      const userInMemory = this.userSubject.value;
      if (userInMemory) {
        return userInMemory;
      }

      // Check Preferences
      const result = await Preferences.get({ key: 'userData' });
      if (result.value) {
        const user = JSON.parse(result.value);
        this.userSubject.next(user);
        return user;
      }
      
      return null;
    } catch (error) {
      console.error('Error getting user data:', error);
      return null;
    }
  }

  // Get current user synchronously
  getCurrentUser(): User | null {
    return this.userSubject.value;
  }

  // Update user data
  async updateUserData(userData: Partial<User>): Promise<void> {
    try {
      const currentUser = this.userSubject.value;
      if (currentUser) {
        const updatedUser = { ...currentUser, ...userData };
        await Preferences.set({
          key: 'userData',
          value: JSON.stringify(updatedUser)
        });
        this.userSubject.next(updatedUser);
      }
    } catch (error) {
      console.error('Error updating user data:', error);
    }
  }

  // Check if authenticated
  async isAuthenticated(): Promise<boolean> {
    const token = await this.getToken();
    if (!token) {
      return false;
    }
    
    // Check if token is expired
    if (this.isTokenExpired(token)) {
      await this.logout();
      return false;
    }
    
    return true;
  }

  // Check if authenticated synchronously
  isAuthenticatedSync(): boolean {
    const token = this.tokenSubject.value;
    return !!token && !this.isTokenExpired(token);
  }

  // Check if JWT token is expired
  private isTokenExpired(token: string): boolean {
    try {
      const payload = this.decodeToken(token);
      if (!payload || !payload.exp) {
        return true;
      }
      
      const expiryTime = payload.exp * 1000; // Convert to milliseconds
      const currentTime = Date.now();
      const isExpired = expiryTime < currentTime;
      
      if (isExpired) {
        console.warn('🕐 Token expired at:', new Date(expiryTime));
      }
      
      return isExpired;
    } catch (error) {
      console.error('❌ Error checking token expiry:', error);
      return true;
    }
  }

  // Decode JWT token
  private decodeToken(token: string): any {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return JSON.parse(jsonPayload);
    } catch (error) {
      console.error('❌ Error decoding token:', error);
      return null;
    }
  }

  // Get token expiry date
  getTokenExpiryDate(): Date | null {
    const token = this.tokenSubject.value;
    if (!token) return null;
    
    const payload = this.decodeToken(token);
    if (!payload || !payload.exp) return null;
    
    return new Date(payload.exp * 1000);
  }

  // Get days until token expires
  getDaysUntilExpiry(): number | null {
    const expiryDate = this.getTokenExpiryDate();
    if (!expiryDate) return null;
    
    const now = new Date();
    const diffTime = expiryDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays;
  }

  // Backwards compatibility getters
  get isLoggedIn(): boolean {
    return this.isAuthenticatedSubject.value;
  }

  get currentUser(): User | null {
    return this.userSubject.value;
  }
}
