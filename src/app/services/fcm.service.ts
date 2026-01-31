import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { 
  PushNotifications, 
  Token, 
  PushNotificationSchema,
  ActionPerformed 
} from '@capacitor/push-notifications';
import { Capacitor } from '@capacitor/core';
import { Platform } from '@ionic/angular/standalone';
import { BehaviorSubject, firstValueFrom } from 'rxjs';


@Injectable({
  providedIn: 'root'
})
export class FcmService {
  private apiUrl = 'https://sales.ekarigar.com/backend';
  private fcmTokenSubject = new BehaviorSubject<string | null>(null);
  public fcmToken$ = this.fcmTokenSubject.asObservable();
  
  private newLeadSubject = new BehaviorSubject<any>(null);
  public newLead$ = this.newLeadSubject.asObservable();


  constructor(
    private http: HttpClient,
    private platform: Platform
  ) {}


  async initializePushNotifications(userId: number) {
    if (!Capacitor.isNativePlatform()) {
      console.log('Not a native platform, push notifications disabled');
      return;
    }


    try {
      const permission = await PushNotifications.requestPermissions();
      
      if (permission.receive !== 'granted') {
        console.log('Push notification permission denied');
        return;
      }

      console.log('Push notification permission granted');
      await PushNotifications.register();


    } catch (error) {
      console.error('FCM initialization error:', error);
    }


    PushNotifications.addListener('registration', async (token: Token) => {
      console.log('FCM Token:', token.value);
      console.log('Device Platform:', Capacitor.getPlatform());
      
      this.fcmTokenSubject.next(token.value);
      await this.saveFcmTokenToBackend(userId, token.value);
    });


    PushNotifications.addListener('registrationError', (error) => {
      console.error('FCM registration error:', error);
    });


    PushNotifications.addListener(
      'pushNotificationReceived',
      (notification: PushNotificationSchema) => {
        console.log('Push notification received:', notification);
        if (notification.data && notification.data['type'] === 'new_lead') {
          this.newLeadSubject.next(notification.data);
        }
      }
    );


    PushNotifications.addListener(
      'pushNotificationActionPerformed',
      (action: ActionPerformed) => {
        console.log('Push notification action performed:', action);
        if (action.notification.data && action.notification.data['type'] === 'new_lead') {
          this.newLeadSubject.next(action.notification.data);
        }
      }
    );
  }


  async saveFcmTokenToBackend(userId: number, fcmToken: string): Promise<void> {
    try {
      const deviceType = Capacitor.getPlatform();
      
      await firstValueFrom(
        this.http.post(
          `${this.apiUrl}/api/save-fcm-token`,
          {
            user_id: userId,
            fcm_token: fcmToken,
            device_type: deviceType
          }
        )
      );
      
      console.log('FCM token saved successfully to backend');
      
    } catch (error: any) {
      console.error('Token save error:', error);
    }
  }


  async removeAllListeners() {
    await PushNotifications.removeAllListeners();
    console.log('All push notification listeners removed');
  }
}

