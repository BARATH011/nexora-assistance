import { Injectable, NgZone, OnDestroy, signal, computed } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { environment } from 'src/environments/environment';
import { DattaConfig } from 'src/app/app-config';

export type NetworkLevel = 'offline' | 'poor' | 'fair' | 'good' | 'excellent';

// Smart intervals to prevent network crowding and browser sluggishness
const ACTIVE_INTERVAL_MS = 30000;   // 30 seconds when active (down from 5s)
const IDLE_INTERVAL_MS = 60000;     // 60 seconds when idle
const IDLE_THRESHOLD_MS = 120000;   // 2 minutes of no user interaction = idle

@Injectable({
  providedIn: 'root'
})
export class NetworkStatusService implements OnDestroy {
  readonly online = signal<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  readonly pingMs = signal<number | null>(null);
  readonly isMeasuring = signal<boolean>(false);

  readonly level = computed<NetworkLevel>(() => {
    if (!this.online() || this.pingMs() === null) {
      return 'offline';
    }
    const ms = this.pingMs()!;
    if (ms < 80) return 'excellent';
    if (ms < 150) return 'good';
    if (ms < 300) return 'fair';
    return 'poor';
  });

  private timerId: any = null;
  private currentAbortController: AbortController | null = null;
  private isMeasuringCall = false;

  private lastHighPingToastTime = 0;
  private lastOfflineToastTime = 0;
  private isInitialCheck = true;
  private lastUserActivityTime = Date.now();

  private readonly handleOnline = () => {
    this.ngZone.runOutsideAngular(() => {
      this.measurePing();
      this.restartTimer();
    });
  };

  private readonly handleOffline = () => {
    if (this.currentAbortController) {
      this.currentAbortController.abort();
      this.currentAbortController = null;
    }
    this.stopTimer();
    this.updateStatus(false, null);
  };

  private readonly handleVisibilityChange = () => {
    if (typeof document === 'undefined') return;
    if (document.hidden) {
      // Pause completely while user is not looking at this tab
      this.stopTimer();
    } else {
      // Tab became visible again: refresh ping once and resume gentle timer
      this.lastUserActivityTime = Date.now();
      this.ngZone.runOutsideAngular(() => {
        this.measurePing();
        this.restartTimer();
      });
    }
  };

  private readonly handleUserActivity = () => {
    const wasIdle = (Date.now() - this.lastUserActivityTime) > IDLE_THRESHOLD_MS;
    this.lastUserActivityTime = Date.now();
    if (wasIdle && typeof document !== 'undefined' && !document.hidden) {
      this.restartTimer();
    }
  };

  constructor(
    private ngZone: NgZone,
    private toastr: ToastrService
  ) {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', this.handleOnline);
      window.addEventListener('offline', this.handleOffline);
      document.addEventListener('visibilitychange', this.handleVisibilityChange);

      // Track user interaction to intelligently slow down when user is idle
      window.addEventListener('mousedown', this.handleUserActivity, { passive: true });
      window.addEventListener('keydown', this.handleUserActivity, { passive: true });

      // Run initial check and start gentle 30s timer outside NgZone
      this.ngZone.runOutsideAngular(() => {
        this.measurePing();
        this.restartTimer();
      });
    }
  }

  private stopTimer(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private restartTimer(): void {
    this.stopTimer();
    if (typeof document !== 'undefined' && document.hidden) {
      return;
    }

    const isIdle = (Date.now() - this.lastUserActivityTime) > IDLE_THRESHOLD_MS;
    const interval = isIdle ? IDLE_INTERVAL_MS : ACTIVE_INTERVAL_MS;

    this.timerId = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) {
        this.stopTimer();
        return;
      }
      this.measurePing();
    }, interval);
  }

  private get apiBaseUrl(): string {
    const rawUrl = (environment as any)?.apiBaseUrl || (environment as any)?.apiUrl || DattaConfig.apiUrl || 'http://localhost:3000/api';
    return rawUrl.replace(/\/+$/, '');
  }

  public async measurePing(): Promise<void> {
    if (typeof window === 'undefined') return;

    if (!navigator.onLine) {
      this.updateStatus(false, null);
      return;
    }

    if (this.isMeasuringCall) {
      return;
    }
    this.isMeasuringCall = true;
    this.ngZone.run(() => this.isMeasuring.set(true));

    const controller = new AbortController();
    this.currentAbortController = controller;

    const timeoutId = window.setTimeout(() => {
      try {
        controller.abort();
      } catch {
        // noop
      }
    }, 4000);

    const startTime = performance.now();
    const pingUrl = `${this.apiBaseUrl}/ping?t=${Date.now()}`;

    try {
      const response = await fetch(pingUrl, {
        method: 'GET',
        cache: 'no-store',
        keepalive: true,
        signal: controller.signal
      });

      window.clearTimeout(timeoutId);
      this.currentAbortController = null;

      if (response.ok || response.status === 204) {
        const endTime = performance.now();
        const rtt = Math.round(endTime - startTime);
        this.updateStatus(true, rtt);
      } else {
        this.updateStatus(false, null);
      }
    } catch {
      window.clearTimeout(timeoutId);
      this.currentAbortController = null;
      this.updateStatus(false, null);
    } finally {
      this.isMeasuringCall = false;
      this.ngZone.run(() => this.isMeasuring.set(false));
    }
  }

  private updateStatus(isOnline: boolean, ping: number | null): void {
    const previousLevel = this.level();

    // Only re-enter the Angular zone when updating signals
    this.ngZone.run(() => {
      if (this.online() !== isOnline) {
        this.online.set(isOnline);
      }
      this.pingMs.set(ping);

      const currentLevel = this.level();

      // Don't toast on the initial boot check
      if (this.isInitialCheck) {
        this.isInitialCheck = false;
        return;
      }

      const now = Date.now();

      // 1. High ping alert (level === 'poor', ping >= 300ms)
      if (currentLevel === 'poor' && ping !== null) {
        const shouldToast =
          previousLevel !== 'poor' || (now - this.lastHighPingToastTime > 60000);

        if (shouldToast) {
          this.lastHighPingToastTime = now;
          this.toastr.warning(
            `High latency detected (${ping} ms). Network responses may feel slow.`,
            'High Ping Warning',
            {
              timeOut: 4500,
              progressBar: true,
              closeButton: true,
              positionClass: 'toast-top-right'
            }
          );
        }
      }

      // 2. Offline alert (currentLevel === 'offline')
      else if (currentLevel === 'offline') {
        const shouldToast =
          previousLevel !== 'offline' || (now - this.lastOfflineToastTime > 60000);

        if (shouldToast) {
          this.lastOfflineToastTime = now;
          this.toastr.error(
            'Network connection lost. Please check your internet or server connection.',
            'Connection Offline',
            {
              timeOut: 4500,
              progressBar: true,
              closeButton: true,
              positionClass: 'toast-top-right'
            }
          );
        }
      }
    });
  }

  ngOnDestroy(): void {
    this.stopTimer();
    if (this.currentAbortController) {
      this.currentAbortController.abort();
      this.currentAbortController = null;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this.handleOnline);
      window.removeEventListener('offline', this.handleOffline);
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
      window.removeEventListener('mousedown', this.handleUserActivity);
      window.removeEventListener('keydown', this.handleUserActivity);
    }
  }
}
