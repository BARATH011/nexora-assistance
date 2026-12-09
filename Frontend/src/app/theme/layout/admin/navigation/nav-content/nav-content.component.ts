// angular import
import { Component, EventEmitter, OnInit, Output, ViewChild  } from '@angular/core';
import { Location } from '@angular/common';

// project import
import { NavigationItem } from '../navigation';
import { environment } from 'src/environments/environment';
import { ApiService } from 'src/app/_services/api.service';
import { UserAccessService } from 'src/app/_services/user-access.service';

import { DynamicTabsComponent } from 'src/app/dynamic-tabs/dynamic-tabs.component';
import { TabContentComponent } from 'src/app/dynamic-tabs/tab-content/tab-content.component';
@Component({
  selector: 'app-nav-content',
  templateUrl: './nav-content.component.html',
  styleUrls: ['./nav-content.component.scss'],
})
export class NavContentComponent implements OnInit {
  // public props
  title = 'Demo application for version numbering';
  currentApplicationVersion = environment.appVersion;
  @Output() onNavCollapsedMob = new EventEmitter();
  navigation: any;
  windowWidth: number;

  // constructor
  constructor(
    public nav: NavigationItem,
    private userAccessService: UserAccessService,
    private apiService: ApiService,
    private location: Location,
  ) {
    this.windowWidth = window.innerWidth;
    //this.navigation = this.nav.get();
  }

  // life cycle event

ngOnInit() {
  this.navigation = this.userAccessService.getUserPermissions();

  const userId = this.navigation.find((menu: any) => menu.user_id)?.user_id;

  if (userId) {
    this.applyUserMenuSortOrder(this.navigation,userId);
  }

  if (this.windowWidth < 992) {
    setTimeout(() => {
      document.querySelector('.pcoded-navbar')?.classList.add('menupos-static');
      (document.querySelector('#nav-ps-datta') as HTMLElement).style.maxHeight = '100%';
    },500);
  }
}
  // private applyUserMenuSortOrder(menus: any[],userId: number) {
  //   const sortMenu = (items: any[],parentId: number) => {
  //     this.apiService.get(
  //       'usersmenuaccess/userMenuSortOrder/' + userId + '/' + parentId
  //     ).subscribe(
  //       (response: any) => {
  //         const savedOrder = response?.data || [];

  //         if (savedOrder.length) {
  //           const orderMap = new Map<number,number>();

  //           savedOrder.forEach((item: any) => {
  //             orderMap.set(Number(item.menu_id),Number(item.sort_order));
  //           });

  //           items.sort((a: any,b: any) => {
  //             const orderA = orderMap.get(Number(a.menu_id));
  //             const orderB = orderMap.get(Number(b.menu_id));

  //             if (orderA === undefined && orderB === undefined) return 0;
  //             if (orderA === undefined) return 1;
  //             if (orderB === undefined) return -1;

  //             return orderA - orderB;
  //           });
  //         }

  //         items.forEach((item: any) => {
  //           if (item.children?.length) {
  //             sortMenu(item.children,Number(item.menu_id));
  //           }
  //         });
  //       },
  //       error => {
  //         console.error('Error loading user menu sort order:',error);
  //       }
  //     );
  //   };

  //   sortMenu(menus,1);
  // }

  private applyUserMenuSortOrder(menus: any[], userId: number) {
  this.apiService.get('usersmenuaccess/userMenuSortOrders/' + userId).subscribe(
    (response: any) => {
      const savedOrder = response?.data || [];
      const orderMap = new Map<number, number>();

      savedOrder.forEach((item: any) => {
        orderMap.set(Number(item.menu_id), Number(item.sort_order));
      });

      const sortMenu = (items: any[]) => {
        items.sort((a: any, b: any) => {
          const orderA = orderMap.get(Number(a.menu_id));
          const orderB = orderMap.get(Number(b.menu_id));

          if (orderA === undefined && orderB === undefined) return 0;
          if (orderA === undefined) return 1;
          if (orderB === undefined) return -1;

          return orderA - orderB;
        });

        items.forEach((item: any) => {
          if (item.children?.length) {
            sortMenu(item.children);
          }
        });
      };

      sortMenu(menus);
    },
    error => {
      console.error('Error loading user menu sort order:', error);
    }
  );
}
  hasPermission(menu: string, permissionType: string) {
    const permissions = this.userAccessService.getPermissionForMenu(menu);
    return permissions ? permissions[permissionType] : false;
  }

  // public method
  navMob() {
    if (
      this.windowWidth < 992 &&
      document
        .querySelector('app-navigation.pcoded-navbar')
        .classList.contains('mob-open')
    ) {
      this.onNavCollapsedMob.emit();
    }
  }

  fireOutClick() {
    let current_url = this.location.path();
    if (this.location['_baseHref']) {
      current_url = this.location['_baseHref'] + this.location.path();
    }
    const link = "a.nav-link[ href='" + current_url + "' ]";
    const ele = document.querySelector(link);
    if (ele !== null && ele !== undefined) {
      const parent = ele.parentElement;
      const up_parent = parent.parentElement.parentElement;
      const last_parent = up_parent.parentElement;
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
  }

  @ViewChild(DynamicTabsComponent) dynamicTabs!: DynamicTabsComponent;

  // Map menu items to their corresponding components
  menuComponentMap: { [key: string]: any } = {
    
  };

    // Function to handle menu clicks and open a tab
  //   openTab(item:any, title: string, key: string): void {
  // alert("test:"+key)
  //   //  const component = this.menuComponentMap[key];
  //     // const component =  TabContentComponent
  //     // if (component) {
  //     //   this.dynamicTabs.openTab(title, component, key );
  //     // }
  //     this.dynamicTabs.openTab(title, key);
      
  //   }

    // openTab(item:any, title: string, route: string): void {
    //   const existingTabIndex = this.tabs.findIndex((tab) => tab.route === route);
    //   if (existingTabIndex !== -1) {
    //     this.activeTab = existingTabIndex; // Switch to existing tab
    //   } else {
    //     this.tabs.push({ title, route });
    //     this.activeTab = this.tabs.length - 1;
    //   }
  
    //   // Navigate to the selected route
    //   this.router.navigate([route]);
    // }

    @Output() openTabEvent = new EventEmitter<{ title: string; route: string }>();

    openTab(title: string, route: string): void {
     
      this.openTabEvent.emit({ title, route });
    }
}
