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
  this.applyMenuIcons(this.navigation);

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
      this.applyMenuIcons(menus);
    },
    error => {
      console.error('Error loading user menu sort order:', error);
    }
  );
}
  private applyMenuIcons(items: any[]): void {
    if (!Array.isArray(items)) return;
    for (const item of items) {
      if (!item) continue;
      if (item.type !== 'group') {
        item.icon = this.resolveMenuIcon(item);
      }
      if (Array.isArray(item.children) && item.children.length > 0) {
        this.applyMenuIcons(item.children);
      }
    }
  }

  private resolveMenuIcon(item: any): string {
    const title = String(item?.title || '').toLowerCase();
    const url = String(item?.url || '').toLowerCase();
    const key = `${title} ${url}`;

    if (key.includes('nexora assistance') || key.includes('chatbot')) return 'feather icon-cpu';
    if (key.includes('datamesh')) return 'feather icon-share-2';
    if (key.includes('database') || key.includes('connection')) return 'feather icon-server';
    if (key.includes('dashboard')) return 'feather icon-layout';

    if (key.includes('sales return') || key.includes('credit note')) return 'feather icon-rotate-ccw';
    if (key.includes('sales invoice') || key.includes('ar invoice')) return 'feather icon-file-plus';
    if (key.includes('sales quotation')) return 'feather icon-file-text';
    if (key.includes('sales order')) return 'feather icon-clipboard';
    if (key.includes('delivery')) return 'feather icon-navigation-2';
    if (key.includes('enquiry')) return 'feather icon-help-circle';
    if (key.includes('sales')) return 'feather icon-shopping-cart';

    if (key.includes('purchase return') || key.includes('debit note')) return 'feather icon-rotate-cw';
    if (key.includes('purchase invoice') || key.includes('ap invoice')) return 'feather icon-file-minus';
    if (key.includes('goods receipt') || key.includes('grn')) return 'feather icon-download';
    if (key.includes('purchase order') || key.includes('lpo')) return 'feather icon-clipboard';
    if (key.includes('approved vendor')) return 'feather icon-check-circle';
    if (key.includes('purchase')) return 'feather icon-inbox';

    if (key.includes('stock transfer') || key.includes('material transfer')) return 'feather icon-repeat';
    if (key.includes('warehouse')) return 'feather icon-home';
    if (key.includes('item group')) return 'feather icon-layers';
    if (key.includes('uom')) return 'feather icon-hash';
    if (key.includes('items') || key.includes('item ')) return 'feather icon-package';
    if (key.includes('inventory') || key.includes('stock') || key.includes('material')) return 'feather icon-box';

    if (key.includes('chart') && key.includes('account')) return 'feather icon-book';
    if (key.includes('journal')) return 'feather icon-edit-2';
    if (key.includes('reconcil')) return 'feather icon-check-square';
    if (key.includes('incoming') || key.includes('receipt')) return 'feather icon-arrow-down-left';
    if (key.includes('outgoing') || key.includes('payment')) return 'feather icon-arrow-up-right';
    if (key.includes('bank')) return 'feather icon-credit-card';
    if (key.includes('financ') || key.includes('account')) return 'feather icon-bar-chart-2';

    if (key.includes('business partner') || key.includes('customer') || key.includes('supplier')) return 'feather icon-user-check';
    if (key.includes('payroll') || key.includes('salary')) return 'feather icon-award';
    if (key.includes('attendance')) return 'feather icon-clock';
    if (key.includes('leave')) return 'feather icon-calendar';
    if (key.includes('employee') || key.includes('hr')) return 'feather icon-user';
    if (key.includes('users') || key.includes('user ')) return 'feather icon-users';
    if (key.includes('department')) return 'feather icon-grid';
    if (key.includes('branch')) return 'feather icon-map-pin';
    if (key.includes('country')) return 'feather icon-globe';
    if (key.includes('company')) return 'feather icon-briefcase';
    if (key.includes('tax')) return 'feather icon-percent';
    if (key.includes('price') || key.includes('freight') || key.includes('shipping')) return 'feather icon-tag';
    if (key.includes('target')) return 'feather icon-target';

    if (key.includes('report')) return 'feather icon-pie-chart';
    if (key.includes('approval')) return 'feather icon-check-square';
    if (key.includes('alert') || key.includes('notification')) return 'feather icon-bell';
    if (key.includes('message') || key.includes('inbox')) return 'feather icon-mail';
    if (key.includes('crm')) return 'feather icon-phone-call';
    if (key.includes('project')) return 'feather icon-folder';
    if (key.includes('maintenance')) return 'feather icon-activity';
    if (key.includes('quality')) return 'feather icon-shield';
    if (key.includes('production') || key.includes('jobwork') || key.includes('sub-contract')) return 'feather icon-aperture';
    if (key.includes('document numbering')) return 'feather icon-hash';
    if (key.includes('setting') || key.includes('admin')) return 'feather icon-settings';

    return item?.icon || 'feather icon-circle';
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
