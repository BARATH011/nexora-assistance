import { Component, HostListener, inject, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { MessagingService } from './_services/messaging.service';
import { Messaging, getToken, onMessage } from '@angular/fire/messaging';
import { environment } from 'src/environments/environment';
import { NotificationService } from './_services/notification.service';
import { ThemeService } from './_services/theme.service';
import { UsersComponent } from './users/users.component';
 
import { TabService } from 'src/app/_services/tab.service';
import { TranslationService } from 'src/app/_services/translation.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent implements OnInit {
  title = 'cprofit-admin';
  @HostListener('document:contextmenu', ['$event'])
  onRightClick(event: MouseEvent) {
    event.preventDefault();
  }
  message:any;
  currentYear: number = new Date().getFullYear();
  constructor(private router: Router,
    private messagingService: MessagingService,
    private notificationService: NotificationService,
    private themeService: ThemeService,
    private translationService: TranslationService,
    public tabService: TabService,  
  ) {

    //this.messagingService.requestPermission();
    //this.messagingService.listenForMessages();
  }

  ngOnInit() {
    this.router.events.subscribe((evt) => {
      if (!(evt instanceof NavigationEnd)) {
        return;
      }
      window.scrollTo(0, 0);
    });
    //this._getDeviceToken();
    //this._onMessage();
    this.messagingService.requestPermission();
    this.messagingService.receiveMessaging();
    this.message = this.messagingService.currentMessage;
    console.log('Notification received:', this.message);
    this.themeService.loadPalette();
    this.themeService.loadTheme();
    this.themeService.loadMode();
    this.translationService.init();
 
    //this.notificationService.requestPermission();

    // this.notificationService.receiveMessage().subscribe((message) => {
    //   console.log('Notification received:', message);
    //   // Handle the notification data here
    // });

    // this.messagingService.getToken().subscribe(
    //   (token) => {
    //     console.log('Current FCM Token:', token);
    //     // Handle the token (e.g., display it, save it, etc.)
    //   },
    //   (error) => {
    //     console.error('Error getting FCM token:', error);
    //   }
    // );
  }

 
  // private _getDeviceToken(): void {
  //   getToken(this._messaging, { vapidKey: environment.vapidKey })
  //     .then((token) => {
  //       console.log(token);
  //       // save the token in the server, or do whathever you want
  //     })
  //     .catch((error) => console.log('Token error', error));
  // }

  // private _onMessage(): void {
  //   onMessage(this._messaging, {
  //     next: (payload) => console.log('Message', payload),
  //     error: (error) => console.log('Message error', error),
  //     complete: () => console.log('Done listening to messages'),
  //   });
  // }

   
}
