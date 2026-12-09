import { Component, EventEmitter, Input, Output } from '@angular/core';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-nav-bar',
  templateUrl: './nav-bar.component.html',
  styleUrls: ['./nav-bar.component.scss'],
})
export class NavBarComponent {
  // public props
  @Input() navCollapsed: boolean = false;
  @Output() NavCollapse = new EventEmitter();
  @Output() NavCollapsedMob = new EventEmitter();
  navCollapsedMob = false;
  headerStyle: string = '';
  menuClass: boolean = false;
  collapseStyle: string = 'none';

  constructor(private tabService: TabService) {}

  onLogoClick(event?: Event): void {
    if (event) {
      event.preventDefault();
    }
    this.tabService.navigateToDashboard();
  }

  // public method
  toggleMobOption() {
    this.menuClass = !this.menuClass;
    this.headerStyle = this.menuClass ? 'none' : '';
    this.collapseStyle = this.menuClass ? 'block' : 'none';
  }
}
