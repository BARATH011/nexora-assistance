// angular import
import {
  Component,
  EventEmitter,
  Input,
  Output,
  OnInit,
  OnDestroy,
  ElementRef,
  HostListener,
} from '@angular/core';
import { Router, NavigationStart } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

// project import
import { DattaConfig } from 'src/app/app-config';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-navigation',
  templateUrl: './navigation.component.html',
  styleUrls: ['./navigation.component.scss'],
})
export class NavigationComponent implements OnInit, OnDestroy {
  // public props
  @Input() navCollapsed: any;
  @Output() NavCollapse = new EventEmitter();
  @Output() NavCollapsedMob = new EventEmitter();
  navCollapsedMob = false;
  windowWidth = window.innerWidth;

  // Datetime & Calendar properties
  currentDate: string = '';
  runningIstTime: string = '';
  runningIstAmPm: string = '';
  calendarMonthName: string = '';
  calendarDays: Array<{ day: number; isCurrentMonth: boolean; isToday: boolean }> = [];
  weekDays: string[] = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  financialYearText: string = '';
  periodText: string = '';
  periodStatus: string = 'Open';

  // Popup open/close state
  isPopupOpen: boolean = false;

  private currentCalDate = new Date();
  private timerId: any;
  private routerSub?: Subscription;
  private tabSub?: Subscription;

  // constructor
  constructor(
    private router: Router,
    private tabService: TabService,
    private elementRef: ElementRef
  ) {
    if (this.navCollapsed === undefined) {
      this.navCollapsed =
        this.windowWidth >= 992 ? DattaConfig.isCollapseMenu : false;
    }
    this.updateIstDateTime();
    this.updateFinancialYearAndPeriod();
    this.generateCalendar(this.currentCalDate);
  }

  ngOnInit(): void {
    // 1-second interval to update running IST time
    this.timerId = setInterval(() => {
      this.updateIstDateTime();
    }, 1000);

    // Auto-close popup when navigating to another route
    this.routerSub = this.router.events
      .pipe(filter(event => event instanceof NavigationStart))
      .subscribe(() => {
        this.closePopup();
      });

    // Auto-close popup when opening or switching tabs
    this.tabSub = this.tabService.addTabObservable.subscribe(() => {
      this.closePopup();
    });
  }

  ngOnDestroy(): void {
    if (this.timerId) {
      clearInterval(this.timerId);
    }
    this.routerSub?.unsubscribe();
    this.tabSub?.unsubscribe();
  }

  togglePopup(event?: MouseEvent): void {
    if (event) {
      event.stopPropagation();
    }
    this.isPopupOpen = !this.isPopupOpen;
  }

  closePopup(): void {
    this.isPopupOpen = false;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (
      this.isPopupOpen &&
      this.elementRef &&
      !this.elementRef.nativeElement.contains(event.target)
    ) {
      this.closePopup();
    }
  }

  @HostListener('document:keydown.escape', ['$event'])
  onEscapePressed(event: KeyboardEvent): void {
    this.closePopup();
  }

  // public methods
  navCollapse() {
    if (this.windowWidth >= 992) {
      this.navCollapsed = !this.navCollapsed;
      this.NavCollapse.emit();
    }
  }

  navCollapseMob() {
    if (this.windowWidth < 992) {
      this.NavCollapsedMob.emit();
    }
  }

  private updateFinancialYearAndPeriod(): void {
    const now = new Date();
    const month = now.getMonth(); // 0 = Jan, 3 = Apr, 9 = Oct
    const year = now.getFullYear();

    // Indian Financial Year: Apr (month 3) to Mar (month 2)
    const startYear = month >= 3 ? year : year - 1;
    const endYearShort = String((startYear + 1) % 100).padStart(2, '0');
    this.financialYearText = `FY ${startYear}-${endYearShort}`;

    const monthName = now.toLocaleDateString('en-US', { month: 'short' });
    this.periodText = `Period: ${monthName} ${year}`;
    this.periodStatus = 'Open';
  }

  private updateIstDateTime(): void {
    const now = new Date();

    // Date with weekday, month, day, and year: e.g. "Thu, Oct 15, 2026"
    this.currentDate = now.toLocaleDateString('en-US', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    // Time: e.g. "11:51:07 AM"
    const rawTime = now.toLocaleTimeString('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });

    const cleanTime = rawTime.replace(/\s+/g, ' ').trim();
    const parts = cleanTime.split(' ');
    this.runningIstTime = parts[0] || cleanTime;
    this.runningIstAmPm = (parts[1] || '').toUpperCase();
  }

  generateCalendar(date: Date): void {
    const year = date.getFullYear();
    const month = date.getMonth();

    this.calendarMonthName = date.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });

    const firstDayIndex = new Date(year, month, 1).getDay();
    const lastDate = new Date(year, month + 1, 0).getDate();
    const prevMonthLastDate = new Date(year, month, 0).getDate();

    const days: Array<{ day: number; isCurrentMonth: boolean; isToday: boolean }> = [];
    const today = new Date();
    const isCurrentYearAndMonth =
      today.getFullYear() === year && today.getMonth() === month;

    // Previous month trailing days
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      days.push({
        day: prevMonthLastDate - i,
        isCurrentMonth: false,
        isToday: false,
      });
    }

    // Current month days
    for (let i = 1; i <= lastDate; i++) {
      days.push({
        day: i,
        isCurrentMonth: true,
        isToday: isCurrentYearAndMonth && today.getDate() === i,
      });
    }

    // Next month leading days
    const remaining = (7 - (days.length % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      days.push({
        day: i,
        isCurrentMonth: false,
        isToday: false,
      });
    }

    this.calendarDays = days;
  }

  prevMonth(event?: MouseEvent): void {
    if (event) {
      event.stopPropagation();
    }
    this.currentCalDate = new Date(
      this.currentCalDate.getFullYear(),
      this.currentCalDate.getMonth() - 1,
      1
    );
    this.generateCalendar(this.currentCalDate);
  }

  nextMonth(event?: MouseEvent): void {
    if (event) {
      event.stopPropagation();
    }
    this.currentCalDate = new Date(
      this.currentCalDate.getFullYear(),
      this.currentCalDate.getMonth() + 1,
      1
    );
    this.generateCalendar(this.currentCalDate);
  }

  goToToday(event?: MouseEvent): void {
    if (event) {
      event.stopPropagation();
    }
    this.currentCalDate = new Date();
    this.generateCalendar(this.currentCalDate);
  }
}
