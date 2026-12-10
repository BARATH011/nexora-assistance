import { Component, OnInit, OnDestroy } from '@angular/core';
import { interval, Subscription } from 'rxjs';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';

import { ViewmsgComponent } from '../inbox/viewmsg/viewmsg.component';
import { ViewapprovalComponent } from 'src/app/approval/inbox/viewapproval/viewapproval.component';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-notification',
  templateUrl: './notification.component.html',
  styleUrls: ['./notification.component.scss']
})
export class NotificationComponent implements OnInit, OnDestroy {

  notifications: any[] = [];
  newNotificationCount: number = 0;
  lastChecked: Date = new Date();
  private checkInterval$: Subscription;
  modalRef: any;

  constructor(
    private apiService: ApiService,
    private modalService: ModalService,
    private tabService: TabService,
  ) { }

  ngOnInit() {
    this.loadNotifications();

    // Check for new notifications every 1 minute
    this.checkInterval$ = interval(60000).subscribe(() => this.checkForNewNotifications());
  }

  ngOnDestroy() {
    if (this.checkInterval$) {
      this.checkInterval$.unsubscribe();
    }
  }

  changemenu(title: string, url: string, dropdown?: any) {
    if (dropdown) {
      dropdown.close();
    }
    this.tabService.changeMenuType(title, '', url);
  }

  checkForNewNotifications() {
    this.apiService.postWithoutLoader('notifications/new', { lastChecked: this.lastChecked }).subscribe(response => {
      if (response && response.data) {
        this.notifications = [...response.data.notifications];
        this.newNotificationCount = response.data.notifyCount;
        if (this.newNotificationCount > 0) {
          this.lastChecked = new Date(); 
        }
      }
    });
  }

  loadNotifications() {
    this.apiService.get('notifications').subscribe(response => {
      if (response && response.data) {
        this.notifications = [...response.data.notifications];
        this.newNotificationCount = response.data.notifyCount;
        this.lastChecked = new Date(); // Set initial lastChecked to now
      }
    });
  }

  markAsRead() {
    this.notifications = [];
    this.newNotificationCount = 0;
    this.apiService.get('notifications/read').subscribe(() => {
      this.loadNotifications(); // Reload notifications after marking as read
    });
  }

  openNotification(item: any, dropdown?: any) {
    if (dropdown) {
      dropdown.close();
    }

    if (!item) return;

    const targetId = item.id;

    // 1. Instantly remove from local list so it never appears in the box again
    this.notifications = this.notifications.filter(n => n.id !== targetId);
    if (this.newNotificationCount > 0) {
      this.newNotificationCount--;
    }

    // 2. Mark this specific message as read on the backend immediately
    this.apiService.get('messages/openMessage/' + targetId).subscribe({
      next: () => {},
      error: (err) => console.error('Error marking notification as read:', err)
    });

    // 3. Open the corresponding modal
    if (item.message_type != "Approval") {
      this.modalRef = this.modalService.showStaticModal('lg', 'View Item', ViewmsgComponent);
      this.modalRef.componentInstance.itemId = targetId;
    }
    else {
      this.modalRef = this.modalService.showStaticModal('lg', 'View Item', ViewapprovalComponent);
      this.modalRef.componentInstance.itemId = item.document_ids;
      this.modalRef.componentInstance.messageId = targetId;
    }

    // 4. Refresh notifications when the modal is closed or dismissed to ensure perfect synchronization
    if (this.modalRef && this.modalRef.result) {
      this.modalRef.result.then(
        () => this.loadNotifications(),
        () => this.loadNotifications()
      );
    }
  }

  viewApprovalItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('lg', 'View Item', ViewapprovalComponent);
    this.modalRef.componentInstance.itemId = item.document_ids;
  }

  isAlertType(item: any): boolean {
    if (!item) return false;
    const type = (item.message_type || '').toLowerCase();
    const subject = (item.subject || '').toLowerCase();
    return type === 'alert' || subject.includes('alert') || subject.includes('stock') || subject.includes('warning') || subject.includes('danger') || subject.includes('urgent');
  }

  isApprovalType(item: any): boolean {
    if (!item) return false;
    const type = (item.message_type || '').toLowerCase();
    const subject = (item.subject || '').toLowerCase();
    return type === 'approval' || subject.includes('approval') || subject.includes('approve');
  }

  isAssignmentType(item: any): boolean {
    if (!item) return false;
    const type = (item.message_type || '').toLowerCase();
    const subject = (item.subject || '').toLowerCase();
    return type === 'assignment' || subject.includes('assign') || subject.includes('task');
  }

  getInitials(name: string): string {
    if (!name) return 'SYS';
    const clean = name.trim();
    const parts = clean.split(/\s+/);
    if (parts.length === 1) {
      return clean.substring(0, Math.min(2, clean.length)).toUpperCase();
    }
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  getUserColor(name: string): string {
    if (!name) return '#475569';
    const colors = [
      '#2563eb', // blue
      '#0d9488', // teal
      '#7c3aed', // purple
      '#0284c7', // sky
      '#4f46e5', // indigo
      '#059669', // emerald
      '#d97706', // amber
      '#e11d48'  // rose
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % colors.length;
    return colors[index];
  }

  getMessageSnippet(item: any): string {
    if (!item || !item.message) return '';
    const plain = item.message.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    if (plain.toLowerCase() === (item.subject || '').toLowerCase()) {
      return '';
    }
    return plain;
  }
}
