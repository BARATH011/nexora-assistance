// angular import
import { AfterViewInit, Component, OnDestroy, OnInit } from '@angular/core';
import { Location } from '@angular/common';

// project import
import { DattaConfig } from 'src/app/app-config';
import { IdleTimeoutService } from 'src/app/_services/idle-timeout.service';
import { UsersService } from 'src/app/_services/users.service';

@Component({
  selector: 'app-admin',
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.scss'],
})
export class AdminComponent implements OnInit, AfterViewInit, OnDestroy {
  navCollapsed: any;
  navCollapsedMob: boolean;
  windowWidth: number;
  currentYear: number = new Date().getFullYear();
  loading = false;

  constructor(
    private location: Location,
    private idleTimeoutService: IdleTimeoutService,
    private usersService: UsersService
  ) {
    let current_url = this.location.path();
    if (this.location['_baseHref']) {
      current_url = this.location['_baseHref'] + this.location.path();
    }

    this.windowWidth = window.innerWidth;
    this.navCollapsed =
      this.windowWidth >= 992 ? DattaConfig.isCollapseMenu : false;
    this.navCollapsedMob = false;
  }

  ngOnInit(): void {
    this.idleTimeoutService.start();
  }

  // the mobile drawer must start closed — a stray NavCollapsedMob emit during
  // bootstrap can otherwise leave it open on first paint (≤991px)
  ngAfterViewInit(): void {
    if (this.navCollapsedMob) {
      Promise.resolve().then(() => (this.navCollapsedMob = false));
    }
  }

  ngOnDestroy(): void {
    this.idleTimeoutService.stop();
  }

  /**
   * Show the Nexora Chatbot widget for all logged-in users.
   */
  get isChatbotVisible(): boolean {
    const uid = this.usersService.getLoggedInUserId();
    if (uid !== null && uid !== undefined && Number(uid) > 0) {
      return true;
    }
    try {
      const raw = localStorage.getItem('currentUser');
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      const fallbackId = parsed?.data?.user?.id ?? parsed?.user?.id ?? parsed?.id ?? null;
      return fallbackId !== null && Number(fallbackId) > 0;
    } catch {
      return false;
    }
  }

  navMobClick() {
    if (
      this.navCollapsedMob &&
      !document
        .querySelector('app-navigation.pcoded-navbar')
        .classList.contains('mob-open')
    ) {
      this.navCollapsedMob = !this.navCollapsedMob;
      setTimeout(() => {
        this.navCollapsedMob = !this.navCollapsedMob;
      }, 100);
    } else {
      this.navCollapsedMob = !this.navCollapsedMob;
    }
  }
}