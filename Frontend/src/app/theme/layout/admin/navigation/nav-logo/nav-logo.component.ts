import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ApiService } from 'src/app/_services/api.service';
import { DattaConfig } from 'src/app/app-config';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-nav-logo',
  templateUrl: './nav-logo.component.html',
  styleUrls: ['./nav-logo.component.scss'],
})
export class NavLogoComponent {
  // public props
  @Input() navCollapsed: boolean;
  @Output() NavCollapse = new EventEmitter();
  windowWidth = window.innerWidth;
  logo: any;
  settingData: any;
  fileUrl = DattaConfig.fileUrl;

  // constructor
  constructor(
    private apiService: ApiService,
    private tabService: TabService,
  ) {}

  onLogoClick(event?: Event): void {
    if (event) {
      event.preventDefault();
    }
    this.tabService.navigateToDashboard();

    // Close mobile menu if opened
    const mobNavbar = document.querySelector('app-navigation.pcoded-navbar');
    if (mobNavbar && mobNavbar.classList.contains('mob-open')) {
      mobNavbar.classList.remove('mob-open');
    }
  }

  getFilePath(filename) {
    return this.fileUrl + "" + filename;
  }

  // public method
  navCollapse() {
    if (this.windowWidth >= 992) {
      this.navCollapsed = !this.navCollapsed;
      this.NavCollapse.emit();
    }
  }

  ngOnInit() {
   
    this.apiService.get('settings').subscribe(
      (data: any) => {
        this.settingData = data.data;
        this.logo = this.settingData.app_logo
       // console.log("this.navigation:", data.data);
      },
      (error) => {
        console.error("Error fetching menu data", error);
      }
    );
  }
}
