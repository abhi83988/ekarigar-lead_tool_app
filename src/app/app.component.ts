import { Component, OnInit } from '@angular/core';
import { IonApp, IonRouterOutlet, IonMenu, IonHeader, IonToolbar, 
         IonContent, IonList, IonItem, IonLabel, IonIcon, 
         IonMenuToggle, Platform, MenuController } from '@ionic/angular/standalone';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { addIcons } from 'ionicons';
import { 
  homeOutline, 
  personOutline, 
  logOutOutline,
  personCircle,
  locationOutline
} from 'ionicons/icons';
import { App } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { FcmService } from './services/fcm.service';
import { AuthService } from './services/auth.service';
import { filter, take } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: true,
  imports: [
    IonApp, IonRouterOutlet, IonMenu, IonHeader, IonToolbar, 
    IonContent, IonList, IonItem, IonLabel, IonIcon, 
    IonMenuToggle, CommonModule, RouterModule
  ]
})
export class AppComponent implements OnInit {
  userName = '';
  userLocation = 'Noida';
  userId: number | null = null;

  menuItems = [
    { title: 'Home', icon: 'home-outline', route: '/home' },
    // { title: 'My Profile', icon: 'person-outline', route: '/profile' }
  ];

  constructor(
    private platform: Platform,
    private authService: AuthService,
    private fcmService: FcmService,
    private router: Router,
    private menuController: MenuController
  ) {
    this.registerIcons();
  }

  registerIcons() {
    addIcons({
      'home-outline': homeOutline,
      'person-outline': personOutline,
      'log-out-outline': logOutOutline,
      'person-circle': personCircle,
      'location-outline': locationOutline
    });
  }

  async ngOnInit() {
    await this.initializeApp();
    this.setupAppStateListener();
    this.setupBackButtonHandler();
    this.subscribeToAuthChanges();
  }

  async initializeApp() {
    await this.platform.ready();
    
    const isAuthenticated = await this.authService.isAuthenticated();
    
    if (isAuthenticated) {
      await this.loadUserData();
      
      if (this.userId) {
        await this.fcmService.initializePushNotifications(this.userId);
      }
      
     
      this.router.navigate(['/home'], { replaceUrl: true });
    } else {
      this.router.navigate(['/login'], { replaceUrl: true });
    }
    
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      take(1)
    ).subscribe(async () => {
      setTimeout(async () => {
        await SplashScreen.hide({ fadeOutDuration: 300 });
      }, 100);
    });
  }

  async loadUserData() {
    const userData = await this.authService.getUserData();
    if (userData) {
      this.userName = userData.username || 'User';
      this.userId = userData.id;
      this.userLocation = 'Ambala Cantt';
    }
  }

  subscribeToAuthChanges() {
    this.authService.currentUser$.subscribe(async (user) => {
      if (user) {
        this.userName = user.username;
        this.userId = user.id;
        this.userLocation = 'Noida';
        await this.fcmService.initializePushNotifications(user.id);
      } else {
        this.userName = '';
        this.userId = null;
      }
    });
  }

  setupAppStateListener() {
    App.addListener('appStateChange', async ({ isActive }) => {
      if (isActive) {
        console.log('App resumed');
        const isAuth = await this.authService.isAuthenticated();
        if (!isAuth) {
          this.router.navigate(['/login']);
        }
      }
    });
  }

  
  setupBackButtonHandler() {
    App.addListener('backButton', ({ canGoBack }) => {
      const currentUrl = this.router.url;
      
      
      if (currentUrl === '/home' || currentUrl === '/home/') {
        App.exitApp();
      } 
     
      else if (canGoBack) {
        window.history.back();
      } 
    
      else {
        App.exitApp();
      }
    });
  }

  async navigateTo(route: string) {
    await this.menuController.close();
    this.router.navigate([route]);
  }

  async logout() {
    await this.authService.logout();
    await this.menuController.close();
    
    this.router.navigate(['/login'], { replaceUrl: true });
  }
}
