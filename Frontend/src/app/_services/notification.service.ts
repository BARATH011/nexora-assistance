import { Injectable } from '@angular/core';
import { AngularFireMessaging } from '@angular/fire/compat/messaging';
import { BehaviorSubject } from 'rxjs';
 
@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  
  private currentMessageSubject = new BehaviorSubject<any>(null);
  currentMessage = this.currentMessageSubject.asObservable();

  constructor(private angularFireMessaging: AngularFireMessaging) {
    this.angularFireMessaging.messages.subscribe((message) => {
      console.log('Message received: ', message);
      this.currentMessageSubject.next(message);
    });
  }

  // Request notification permission from the user
  requestPermission() {
    this.angularFireMessaging.requestToken.subscribe(
      (token) => {
        console.log('FCM Token:----', token);
        // You can send this token to your server or use it for sending notifications
      },
      (error) => {
        console.error('Error requesting permission:', error);
      }
    );
  }

  // Receive messages from Firebase
  receiveMessage() {
    return this.currentMessage;
  }
}
