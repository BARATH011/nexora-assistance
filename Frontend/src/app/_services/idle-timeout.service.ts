import { Injectable, NgZone, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { timeout } from 'rxjs/operators';
import Swal from 'sweetalert2';
import { AuthService } from './auth.service';
import { ModalMinimizeService } from './modal-minimize.service';
import { TabService } from './tab.service';
import { UserAccessService } from './user-access.service';

export const IDLE_TIMEOUT_MS = 1200000; // 20 minutes total inactivity
export const WARNING_BEFORE_LOGOUT_MS = 15000; // Show warning alert 15 seconds before logout
const ACTIVITY_THROTTLE_MS = 1000; // Throttle resets to at most once per second
const COUNTDOWN_POLL_MS = 500;
const LAST_ACTIVITY_STORAGE_KEY = 'lastActivityTime';
const LOGOUT_API_TIMEOUT_MS = 5000;

@Injectable({
  providedIn: 'root'
})
export class IdleTimeoutService implements OnDestroy {
  private readonly activityEvents: ReadonlyArray<keyof WindowEventMap> = [
    'mousemove',
    'mousedown',
    'keydown',
    'scroll',
    'touchstart',
    'click'
  ];
  private readonly listenerOptions: AddEventListenerOptions = {
    capture: true,
    passive: true
  };

  private timeoutId: number | null = null;
  private countdownIntervalId: number | null = null;
  private isRunning = false;
  private listenersAttached = false;
  private isWarningOpen = false;
  private isLoggingOut = false;
  private lastResetTime = 0;

  private readonly onUserActivity = (): void => {
    if (!this.isRunning || this.isWarningOpen) {
      return;
    }

    const now = Date.now();
    if (now - this.lastResetTime < ACTIVITY_THROTTLE_MS) {
      return;
    }

    if (!this.authService.isLogin()) {
      this.stop();
      if (!this.isLoginRoute()) {
        this.ngZone.run(() => {
          this.router.navigate(['/auth/signin']);
        });
      }
      return;
    }

    this.lastResetTime = now;
    this.writeLastActivityTime(now);
    this.scheduleWarningTimer(this.getIdleWaitBeforeWarningMs());
  };

  constructor(
    private ngZone: NgZone,
    private router: Router,
    private toastr: ToastrService,
    private authService: AuthService,
    private modalMinimizeService: ModalMinimizeService,
    private tabService: TabService,
    private userAccessService: UserAccessService
  ) {}

  /** Start listening for user inactivity when authenticated and not on the login page. */
  start(): void {
    if (typeof window === 'undefined') {
      return;
    }

    if (!this.authService.isLogin() || this.isLoginRoute()) {
      return;
    }

    if (this.isRunning) {
      return;
    }

    this.isRunning = true;
    this.isLoggingOut = false;
    const now = Date.now();
    this.lastResetTime = now;
    this.writeLastActivityTime(now);

    this.ngZone.runOutsideAngular(() => {
      this.attachListeners();
      this.scheduleWarningTimer(this.getIdleWaitBeforeWarningMs());
    });
  }

  /** Stop the inactivity timer, close any open warning alert, and detach all listeners. */
  stop(): void {
    this.clearTimer();
    this.closeWarningModal();
    this.detachListeners();
    this.isRunning = false;
    this.lastResetTime = 0;
    this.clearLastActivityTime();
  }

  ngOnDestroy(): void {
    this.stop();
  }

  private getWarningLeadMs(): number {
    if (IDLE_TIMEOUT_MS <= WARNING_BEFORE_LOGOUT_MS) {
      return Math.max(1000, Math.floor(IDLE_TIMEOUT_MS / 2));
    }
    return WARNING_BEFORE_LOGOUT_MS;
  }

  private getIdleWaitBeforeWarningMs(): number {
    return Math.max(0, IDLE_TIMEOUT_MS - this.getWarningLeadMs());
  }

  private attachListeners(): void {
    if (this.listenersAttached || typeof window === 'undefined') {
      return;
    }

    for (const eventName of this.activityEvents) {
      window.addEventListener(eventName, this.onUserActivity, this.listenerOptions);
    }
    this.listenersAttached = true;
  }

  private detachListeners(): void {
    if (!this.listenersAttached || typeof window === 'undefined') {
      return;
    }

    for (const eventName of this.activityEvents) {
      window.removeEventListener(eventName, this.onUserActivity, this.listenerOptions);
    }
    this.listenersAttached = false;
  }

  private scheduleWarningTimer(delayMs: number): void {
    this.clearTimer();
    this.ngZone.runOutsideAngular(() => {
      this.timeoutId = window.setTimeout(() => {
        this.handleWarningDue();
      }, delayMs);
    });
  }

  private clearTimer(): void {
    if (this.timeoutId !== null) {
      window.clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }

  private clearCountdownInterval(): void {
    if (this.countdownIntervalId !== null) {
      window.clearInterval(this.countdownIntervalId);
      this.countdownIntervalId = null;
    }
  }

  private handleWarningDue(): void {
    if (!this.isRunning || this.isWarningOpen) {
      return;
    }

    if (!this.authService.isLogin()) {
      this.stop();
      if (!this.isLoginRoute()) {
        this.ngZone.run(() => {
          this.router.navigate(['/auth/signin']);
        });
      }
      return;
    }

    const idleWaitMs = this.getIdleWaitBeforeWarningMs();
    const lastActivity = this.readLastActivityTime();
    if (lastActivity !== null) {
      const elapsed = Date.now() - lastActivity;
      if (elapsed >= 0 && elapsed < idleWaitMs) {
        this.scheduleWarningTimer(idleWaitMs - elapsed);
        return;
      }
      if (elapsed >= IDLE_TIMEOUT_MS) {
        this.performAutoLogout(true);
        return;
      }
    }

    const remainingMs =
      lastActivity !== null
        ? Math.max(1000, IDLE_TIMEOUT_MS - (Date.now() - lastActivity))
        : this.getWarningLeadMs();

    this.openWarningAlert(remainingMs);
  }

  private openWarningAlert(remainingMs: number): void {
    if (this.isWarningOpen || !this.isRunning) {
      return;
    }

    this.isWarningOpen = true;
    const deadline = Date.now() + remainingMs;
    const getRemainingSeconds = (): number => Math.max(0, Math.ceil((deadline - Date.now()) / 1000));

    this.ngZone.run(() => {
      Swal.fire({
        title: 'Session Expiring Soon',
        html: `No activity detected. You will be automatically logged out in <strong id="idle-countdown-sec">${getRemainingSeconds()}</strong> seconds.`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Stay Logged In',
        cancelButtonText: 'Logout Now',
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        allowOutsideClick: true,
        allowEscapeKey: true,
        didOpen: () => {
          const popup = Swal.getHtmlContainer();
          const countEl = popup?.querySelector('#idle-countdown-sec');

          this.ngZone.runOutsideAngular(() => {
            this.clearCountdownInterval();
            this.countdownIntervalId = window.setInterval(() => {
              if (!this.isRunning || !this.isWarningOpen) {
                this.clearCountdownInterval();
                return;
              }

              if (!this.authService.isLogin()) {
                this.ngZone.run(() => {
                  this.closeWarningModal();
                  this.stop();
                  if (!this.isLoginRoute()) {
                    this.router.navigate(['/auth/signin']);
                  }
                });
                return;
              }

              // If another tab recorded activity while warning is open, cancel warning and reset.
              const latestActivity = this.readLastActivityTime();
              if (latestActivity !== null) {
                const elapsed = Date.now() - latestActivity;
                const idleWaitMs = this.getIdleWaitBeforeWarningMs();
                if (elapsed >= 0 && elapsed < idleWaitMs) {
                  this.ngZone.run(() => {
                    this.closeWarningModal();
                    this.scheduleWarningTimer(idleWaitMs - elapsed);
                  });
                  return;
                }
              }

              const secondsLeft = getRemainingSeconds();
              if (countEl) {
                countEl.textContent = String(secondsLeft);
              }

              if (secondsLeft <= 0) {
                this.clearCountdownInterval();
                this.ngZone.run(() => {
                  this.closeWarningModal();
                  this.performAutoLogout(true);
                });
              }
            }, COUNTDOWN_POLL_MS);
          });
        },
        willClose: () => {
          this.clearCountdownInterval();
        }
      }).then((result) => {
        this.clearCountdownInterval();
        if (!this.isWarningOpen) {
          // Dismissed programmatically (countdown finished, stop(), or cross-tab activity).
          return;
        }
        this.isWarningOpen = false;

        if (!this.isRunning) {
          return;
        }

        if (result.dismiss === Swal.DismissReason.cancel) {
          this.performAutoLogout(false);
          return;
        }

        this.resetActivityAfterWarning();
      });
    });
  }

  private closeWarningModal(): void {
    this.clearCountdownInterval();
    if (this.isWarningOpen) {
      this.isWarningOpen = false;
      if (Swal.isVisible()) {
        Swal.close();
      }
    }
  }

  private resetActivityAfterWarning(): void {
    const now = Date.now();
    this.lastResetTime = now;
    this.writeLastActivityTime(now);
    this.scheduleWarningTimer(this.getIdleWaitBeforeWarningMs());
  }

  private performAutoLogout(showInactivityNotice: boolean): void {
    if (this.isLoggingOut) {
      return;
    }
    this.isLoggingOut = true;
    this.stop();

    this.ngZone.run(() => {
      const completeLogout = () => {
        this.modalMinimizeService.clearAll();
        this.tabService.clearSavedTabs();
        this.userAccessService.clearUserPermissions();
        this.authService.clearAuthData();
        this.isLoggingOut = false;
        this.router.navigate(['/auth/signin']).then(() => {
          if (showInactivityNotice) {
            this.toastr.warning(
              'You were automatically logged out due to inactivity.',
              'Session Timed Out'
            );
          }
        });
      };

      this.authService.logout()
        .pipe(timeout(LOGOUT_API_TIMEOUT_MS))
        .subscribe({
          next: () => completeLogout(),
          error: () => completeLogout()
        });
    });
  }

  private isLoginRoute(): boolean {
    return this.router.url.includes('/auth/signin');
  }

  private writeLastActivityTime(timestamp: number): void {
    try {
      localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(timestamp));
    } catch {
      // Ignore storage errors
    }
  }

  private readLastActivityTime(): number | null {
    try {
      const raw = localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const parsed = Number(raw);
      return Number.isFinite(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  private clearLastActivityTime(): void {
    try {
      localStorage.removeItem(LAST_ACTIVITY_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}
