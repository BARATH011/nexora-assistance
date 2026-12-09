// angular import
import { Component, Input, ViewChild, EventEmitter, Output } from '@angular/core';


// project import
import { NavigationItem } from '../../navigation';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { DynamicTabsComponent } from 'src/app/dynamic-tabs/dynamic-tabs.component';
import { TabContentComponent } from 'src/app/dynamic-tabs/tab-content/tab-content.component';
import { TabService } from 'src/app/_services/tab.service';
import { Router, ActivatedRoute, ActivatedRouteSnapshot, Route } from '@angular/router';
import { RouteResolverService } from 'src/app/_services/route-resolver.service';
import { SidebarTooltipService } from '../../sidebar-tooltip.service';
import { NexoraAiChatbotService } from 'src/app/nexora-ai-chatbot/nexora-ai-chatbot.service';

@Component({
  selector: 'app-nav-item',
  templateUrl: './nav-item.component.html',
  styleUrls: ['./nav-item.component.scss'],
})
export class NavItemComponent {
  constructor(
    private userAccessService: UserAccessService, 
    private tabService: TabService,
    private router: Router, 
    private activatedRoute: ActivatedRoute,
    private routeResolverService: RouteResolverService,
    private tooltipService: SidebarTooltipService,
    private nexoraAiChatbotService: NexoraAiChatbotService
  ) {}
  // public props
  @Input() item: NavigationItem;
  userMenuView: any;

  ngOnInit() {
    this.userMenuView = this.tabService.getUserMenuView();
  }

  showTooltip(event: MouseEvent) {
    if (this.item?.title) {
      this.tooltipService.show(event.currentTarget as HTMLElement, this.item.title);
    }
  }

  hideTooltip() {
    this.tooltipService.hide();
  }

  // public method
  closeOtherMenu(event) {
    const ele = event.target;
    if (ele !== null && ele !== undefined) {
      const parent = ele.parentElement;
      const up_parent = parent.parentElement.parentElement;
      const last_parent = up_parent.parentElement;
      const sections = document.querySelectorAll('.pcoded-hasmenu');
      for (let i = 0; i < sections.length; i++) {
        sections[i].classList.remove('active');
        sections[i].classList.remove('pcoded-trigger');
      }
      if (parent.classList.contains('pcoded-hasmenu')) {
        parent.classList.add('pcoded-trigger');
        parent.classList.add('active');
      } else if (up_parent.classList.contains('pcoded-hasmenu')) {
        up_parent.classList.add('pcoded-trigger');
        up_parent.classList.add('active');
      } else if (last_parent.classList.contains('pcoded-hasmenu')) {
        last_parent.classList.add('pcoded-trigger');
        last_parent.classList.add('active');
      }
    }
    if (
      document
        .querySelector('app-navigation.pcoded-navbar')
        .classList.contains('mob-open')
    ) {
      document
        .querySelector('app-navigation.pcoded-navbar')
        .classList.remove('mob-open');
    }
  }

  hasPermission(menu: string, permissionType: string) {
    const permissions = this.userAccessService.getPermissionForMenu(menu);
    //console.log("permissions:",permissions);
    //console.log("menu:",menu);
    return permissions ? permissions[permissionType] : false;
  }
  currentComponent: string = '';
  isNexoraAssistanceItem(item: any): boolean {
    const url = (item?.url || '').toString().trim().toLowerCase();
    return url === '/nexora-assistance' || url === 'nexora-assistance';
  }

  openChatbotFromMenu(event?: Event): void {
    if (event) {
      event.preventDefault();
    }
    this.tooltipService.hide();
    this.nexoraAiChatbotService.openChat(true);
  }

  // Function to handle menu clicks and open a tab
  async openTab(item: any, title: string, key: string = 'users') {
    this.tooltipService.hide();
    const component = await this.routeResolverService.getComponentFromRoute(key);
    if (component) {
      if (!this.router.url.includes('/dynamic-tabs')) {
        await this.router.navigate(['/dynamic-tabs']);
      }
      this.tabService.addTabToDynamicTabs(title, component, key, item.menu_id, item.menu_id);
    }
  }

    
      // openTab(title: string, route: string): void {
      //   console.log(`Opening tab in parent: ${title}`);
      //   const existingTab = this.tabs.find((tab) => tab.route === route);
      //   if (!existingTab) {
      //     this.tabs.push({ title, route });
      //   }
      // }

      // openTab(title: string, route: string): void {
     
      //   this.tabService.addTab(title, route);
      //  // this.router.navigate([route]);
      // }


      // @Output() openTabEvent = new EventEmitter<{ title: string; route: string }>();

      // openTab(title: string, route: string): void {
      //   alert(title)
      //   this.openTabEvent.emit({ title, route });
      // }
}
