import { Injectable } from '@angular/core';
import { AngularFireMessaging } from '@angular/fire/compat/messaging';

//import { AngularFireMessaging } from '@angular/fire/messaging';
import { BehaviorSubject, Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class MessagingService {
  currentMessage = new BehaviorSubject<any>(null);

  constructor(private afMessaging: AngularFireMessaging) {}

  // Request permission and get the FCM token
  requestPermission(): void {
    this.afMessaging.requestToken
      .pipe(
        tap(token => {
          console.log('FCM Token:', token);
          // Save the token to your server or local storage
          localStorage.setItem('fcm_token', token);  
        })
      )
      .subscribe(
        (token) => {
          console.log('Token requested successfully');
          return token;
       
        },
        (error) => console.error('Error requesting FCM token:', error)
      );
  }

  receiveMessaging(){
    this.afMessaging.messages.subscribe((payload: any) => {
      console.log("new message receive:", payload);
      this.currentMessage.next(payload);
    })
  }

  // Get the FCM token
  getToken(): Observable<string | null> {
    return this.afMessaging.getToken;
  }

  // Delete the FCM token
  deleteToken(token: string): void {
    this.afMessaging.deleteToken(token).subscribe(
      () => console.log('Token deleted successfully'),
      (error) => console.error('Error deleting FCM token:', error)
    );
  }
}
