import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from 'src/app/_services/api.service';

export interface NavigationItem {
  id: string;
  title: string;
  type: 'item' | 'collapse' | 'group';
  translate?: string;
  icon?: string;
  hidden?: boolean;
  url?: string;
  classes?: string;
  exactMatch?: boolean;
  external?: boolean;
  target?: boolean;
  breadcrumbs?: boolean;
  function?: any;
  children?: Navigation[];
}

export interface Navigation extends NavigationItem {
  children?: NavigationItem[];
}

const NavigationItems = [
  {
    id: 'navigation',
    title: 'Navigation',
    type: 'group',
    icon: 'icon-navigation',
    children: [
      {
        id: 'dashboard',
        title: 'Dashboard',
        type: 'item',
        url: '/dashboard',
        icon: 'feather icon-home',
        classes: 'nav-item',
      },
    ],
  },
  {
    id: 'masters',
    title: 'Admin Controls',
    //type: 'group',
    type: 'collapse',
    icon: 'feather icon-server',
    children: [
      {
        id: 'company',
        title: 'Company Details',
        type: 'item',
        url: '/masters/company-details',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
      {
        id: 'users',
        title: 'Users',
        type: 'item',
        url: '/masters/users',
        icon: 'feather icon-users',
        classes: 'nav-item',
      },
      {
        id: 'department',
        title: 'Departments',
        type: 'item',
        url: 'masters/departments',
        icon: 'feather icon-users',
        classes: 'nav-item',
      },
      {
        id: 'branch',
        title: 'Branch',
        type: 'item',
        url: 'masters/branch',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
      {
        id: 'items',
        title: 'Items',
        type: 'item',
        url: 'masters/items',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
      {
        id: 'item_groups',
        title: 'Item Groups',
        type: 'item',
        url: 'masters/itemgroups',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
      {
        id: 'uom_groups',
        title: 'UoM Groups',
        type: 'item',
        url: 'masters/uomgroups',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
      {
        id: 'shipping_type',
        title: 'Shipping Types',
        type: 'item',
        url: 'masters/shippingtypes',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
      {
        id: 'businesspartner',
        title: 'Business Partner',
        type: 'item',
        url: 'masters/businesspartner',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
      {
        id: 'paymentterms',
        title: 'Payment Terms',
        type: 'item',
        url: 'masters/paymentterms',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
      {
        id: 'warehouses',
        title: 'Ware Houses',
        type: 'item',
        url: 'masters/warehouses',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
      // {
      //   id: 'charts_of_accounts',
      //   title: 'Charts of Accounts',
      //   type: 'item',
      //   url: 'masters/chartsaccounts',
      //   icon: 'feather icon-list',
      //   classes: 'nav-item',
      // },
      // {
      //   id: 'location',
      //   title: 'Location',
      //   type: 'item',
      //   url: 'masters/locations',
      //   icon: 'feather icon-list',
      //   classes: 'nav-item',
      // },
      {
        id: 'Employee',
        title: 'Employee',
        type: 'item',
        url: 'masters/employees',
        icon: 'feather icon-users',
        classes: 'nav-item',
      },
      {
        id: 'Taxgroup',
        title: 'Tax Groups',
        type: 'item',
        url: 'masters/taxgroups',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
      {
        id: 'Pricelist',
        title: 'Price Lists',
        type: 'item',
        url: 'masters/pricelist',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
      {
        id: 'Document_Numbering',
        title: 'Document Numbering',
        type: 'item',
        url: 'masters/document-numbering',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
      {
        id: 'Approved Vendor',
        title: 'Approved Vendor',
        type: 'item',
        url: 'masters/approved-vendor',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
      {
        id: 'freight-setup',
        title: 'Freight Setup',
        type: 'item',
        url: 'masters/freight-setup',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
      {
        id: 'country',
        title: 'Country',
        type: 'item',
        url: 'masters/country',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
      {
        id: 'banks',
        title: 'Banks',
        type: 'item',
        url: 'masters/banks',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
      {
        id: 'target',
        title: 'Target',
        type: 'item',
        url: 'masters/target',
        icon: 'feather icon-target',
        classes: 'nav-item',
      },
    ]
  },

  {
    id: 'financial',
    title: 'Financial',
    type: 'collapse',
    icon: 'feather icon-box',
    children: [
      {
        id: 'charts_of_accounts',
        title: 'Charts of Accounts',
        type: 'item',
        url: 'masters/chartsaccounts',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
      {
        id: 'journal-entry',
        title: 'Journal Entry',
        type: 'item',
        url: 'finance/journal-entry',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
    ]
  },
  {
    id: 'materialmanage',
    title: 'Material Management',
    type: 'collapse',
    icon: 'feather icon-box',
    children: [
      {
        id: 'material_receipt',
        title: 'Material Receipt',
        type: 'item',
        url: 'material/receipt',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
      {
        id: 'material_issue',
        title: 'Material Issue',
        type: 'item',
        url: 'material/issue',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
      {
        id: 'material_transfer_request',
        title: 'Material Transfer Request',
        type: 'item',
        url: 'material/transfer-request',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
      {
        id: 'material_transfer',
        title: 'Material Transfer',
        type: 'item',
        url: 'material/transfer',
        icon: 'feather icon-list',
        classes: 'nav-item',
      },
    ]
  },
  {
    id: 'sales',
    title: 'Sales / AR',
    type: 'collapse',
    icon: 'feather icon-box',
    children: [
      {
        id: 'senquiry',
        title: 'Sales Enquiry',
        type: 'item',
        icon: 'feather icon-list',
        url: '/sales/enquiry',
      },
      {
        id: 'squotation',
        title: 'Sales Quotation',
        type: 'item',
        icon: 'feather icon-list',
        url: '/sales/quotation',
      },
      {
        id: 'sorders',
        title: 'Sales Orders',
        type: 'item',
        icon: 'feather icon-list',
        url: '/sales/orders',
      },
      {
        id: 'sdelivery',
        title: 'Sales Delivery',
        type: 'item',
        icon: 'feather icon-list',
        url: '/sales/delivery',
      },
      {
        id: 'sreturnrequest',
        title: 'Return Request',
        type: 'item',
        icon: 'feather icon-list',
        url: '/sales/returnrequest',
      },
      {
        id: 'sarinvoice',
        title: 'Sales Invoice',
        type: 'item',
        icon: 'feather icon-list',
        url: '/sales/invoice',
      },
      {
        id: 'scredit',
        title: 'Sales Credit Memo',
        type: 'item',
        icon: 'feather icon-list',
        url: '/sales/credit',
      }
    ]
  },
  {
    id: 'purchase',
    title: 'Purchase / AP',
    type: 'collapse',
    icon: 'feather icon-box',
    children: [
      {
        id: 'pindent',
        title: 'Purchase Indent',
        type: 'item',
        icon: 'feather icon-list',
        url: '/purchase/indent',
      },
      // {
      //   id: 'prequest',
      //   title: 'Purchase Request',
      //   type: 'item',
      //   icon: 'feather icon-list',
      //   url: '/purchase/request',
      // },
      {
        id: 'penquiry',
        title: 'Purchase Enquiry',
        type: 'item',
        icon: 'feather icon-list',
        url: '/purchase/enquiry',
      },
      {
        id: 'pquotation',
        title: 'Purchase Quotation',
        type: 'item',
        icon: 'feather icon-list',
        url: '/purchase/quotation',
      },
      {
        id: 'pcomparequote',
        title: 'Compare Quotation',
        type: 'item',
        icon: 'feather icon-list',
        url: '/purchase/comparequotation',
      },
      {
        id: 'porders',
        title: 'Purchase Orders',
        type: 'item',
        icon: 'feather icon-list',
        url: '/purchase/orders',
      },
      {
        id: 'preceipt',
        title: 'Purchase Receipt PO',
        type: 'item',
        icon: 'feather icon-list',
        url: '/purchase/receipt',
      },
      {
        id: 'pinvoice',
        title: 'Purchase Invoice',
        type: 'item',
        icon: 'feather icon-list',
        url: '/purchase/invoice',
      },
      {
        id: 'pcreditmemo',
        title: 'Purchase Credit Memo',
        type: 'item',
        icon: 'feather icon-list',
        url: '/purchase/creditmemo',
      },
      {
        id: 'pgoodsreturn',
        title: 'Purchase Return',
        type: 'item',
        icon: 'feather icon-list',
        url: '/purchase/return',
      },

    ]
  },
  {
    id: 'Payments',
    title: 'Payments',
    type: 'collapse',
    icon: ' fas fa-money-check-alt',
    children: [
      {
        id: 'inPayments',
        title: 'Incoming Payments',
        type: 'item',
        icon: 'feather icon-list',
        url: '/payments/incoming',
      },
      {
        id: 'outPayments',
        title: 'Outgoing Payments',
        type: 'item',
        icon: 'feather icon-list',
        url: '/payments/outgoing',
      },
      {
        id: 'reconcile',
        title: 'Banking Reconcile',
        type: 'item',
        icon: 'feather icon-list',
        url: '/payments/reconcile',
      },
    ]
  },
  {
    id: 'Reports',
    title: 'Reports',
    type: 'collapse',
    icon: 'feather icon-pie-chart',
    children: [
      {
        id: 'pindenrt',
        title: 'Inventory Audit Reports',
        type: 'item',
        icon: 'feather icon-list',
        url: '/reports/inventory-audit',
      },
      {
        id: 'porderreport',
        title: 'Purchase Order Register Reports',
        type: 'item',
        icon: 'feather icon-list',
        url: '/reports/po-register',
      },
      {
        id: 'pindenrt',
        title: 'Sales Order Register Reports',
        type: 'item',
        icon: 'feather icon-list',
        url: '/reports/so-register',
      },
      {
        id: 'itemwisesalesreport',
        title: 'Item Wise Sales Report',
        type: 'item',
        icon: 'feather icon-bar-chart-2',
        url: '/reports/item-wise-sales-report',
      },
    ]
  }
  // {
  //   id: 'ui-element',
  //   title: 'UI ELEMENT',
  //   type: 'group',
  //   icon: 'icon-ui',
  //   children: [
  //     {
  //       id: 'basic',
  //       title: 'Component',
  //       type: 'collapse',
  //       icon: 'feather icon-box',
  //       children: [
  //         {
  //           id: 'button',
  //           title: 'Button',
  //           type: 'item',
  //           url: '/basic/button',
  //         },
  //         {
  //           id: 'badges',
  //           title: 'Badges',
  //           type: 'item',
  //           url: '/basic/badges',
  //         },
  //         {
  //           id: 'breadcrumb-pagination',
  //           title: 'Breadcrumb & Pagination',
  //           type: 'item',
  //           url: '/basic/breadcrumb-paging',
  //         },
  //         {
  //           id: 'collapse',
  //           title: 'Collapse',
  //           type: 'item',
  //           url: '/basic/collapse',
  //         },
  //         {
  //           id: 'tabs-pills',
  //           title: 'Tabs & Pills',
  //           type: 'item',
  //           url: '/basic/tabs-pills',
  //         },
  //         {
  //           id: 'typography',
  //           title: 'Typography',
  //           type: 'item',
  //           url: '/basic/typography',
  //         },
  //       ],
  //     },
  //   ],
  // },
  // {
  //   id: 'forms',
  //   title: 'Forms & Tables',
  //   type: 'group',
  //   icon: 'icon-group',
  //   children: [
  //     {
  //       id: 'forms-element',
  //       title: 'Form Elements',
  //       type: 'item',
  //       url: '/forms/basic',
  //       classes: 'nav-item',
  //       icon: 'feather icon-file-text',
  //     },
  //     {
  //       id: 'tables',
  //       title: 'Tables',
  //       type: 'item',
  //       url: '/tables/bootstrap',
  //       classes: 'nav-item',
  //       icon: 'feather icon-server',
  //     },
  //   ],
  // },
  // {
  //   id: 'chart-maps',
  //   title: 'Chart',
  //   type: 'group',
  //   icon: 'icon-charts',
  //   children: [
  //     {
  //       id: 'apexChart',
  //       title: 'ApexChart',
  //       type: 'item',
  //       url: 'apexchart',
  //       classes: 'nav-item',
  //       icon: 'feather icon-pie-chart',
  //     },
  //   ],
  // },
  // {
  //   id: 'pages',
  //   title: 'Pages',
  //   type: 'group',
  //   icon: 'icon-pages',
  //   children: [
  //     {
  //       id: 'auth',
  //       title: 'Authentication',
  //       type: 'collapse',
  //       icon: 'feather icon-lock',
  //       children: [
  //         {
  //           id: 'signup',
  //           title: 'Sign up',
  //           type: 'item',
  //           url: '/auth/signup',
  //           target: true,
  //           breadcrumbs: false,
  //         },
  //         {
  //           id: 'signin',
  //           title: 'Sign in',
  //           type: 'item',
  //           url: '/auth/signin',
  //           target: true,
  //           breadcrumbs: false,
  //         },
  //       ],
  //     },
  //     {
  //       id: 'sample-page',
  //       title: 'Sample Page',
  //       type: 'item',
  //       url: '/sample-page',
  //       classes: 'nav-item',
  //       icon: 'feather icon-sidebar',
  //     },
  //     {
  //       id: 'disabled-menu',
  //       title: 'Disabled Menu',
  //       type: 'item',
  //       url: 'javascript:',
  //       classes: 'nav-item disabled',
  //       icon: 'feather icon-power',
  //       external: true,
  //     },
  //     {
  //       id: 'buy_now',
  //       title: 'Buy Now',
  //       type: 'item',
  //       icon: 'feather icon-book',
  //       classes: 'nav-item',
  //       url: 'https://codedthemes.com/item/datta-able-angular/',
  //       target: true,
  //       external: true,
  //     },
  //   ],
  // },
];

@Injectable()
export class NavigationItem {
  private navigationItems: any[] = [];

  constructor(private apiService: ApiService) {
    //this.loadNavigationItems(); // Load the items when the service is initialized
  }

  // Load NavigationItems from the API
  private loadNavigationItems(): void {
    this.apiService.get('menusettings/menus')
      .pipe(
        map((response: any) => response.data as NavigationItem[]) // Transform the response data to the expected type
      )
      .subscribe(
        (items: any[]) => {
          this.navigationItems = items;
          console.log("Loaded NavigationItems:", this.navigationItems);
        },
        error => {
          console.error("Failed to load navigation items:", error);
        }
      );
  }

  get() {

    console.log("this.navigationItems:get:", this.navigationItems)
    return NavigationItems;
  }
}


// @Injectable()
// export class NavigationService {
//   NavigationItems: NavigationItem[] = [];

//   constructor(private apiService: ApiService) {
//     this.getMenuData();
//   }

//   private getMenuData(): void {
//     this.apiService.get('menusettings/menu').subscribe(
//       (data: any) => {
//         this.NavigationItems = data.data;
//         console.log("this.NavigationItems:", this.NavigationItems);
//       },
//       (error) => {
//         console.error("Error fetching menu data", error);
//       }
//     );
//   }

//   get(): Observable<NavigationItem[]> {
//     if (this.NavigationItems.length > 0) {
//       return new Observable<NavigationItem[]>((observer) => {
//         observer.next(this.NavigationItems);
//         observer.complete();
//       });
//     } else {
//       return this.apiService.get('menusettings/menu').pipe(
//         map((data: any) => {
//           this.NavigationItems = data.data;
//           return this.NavigationItems;
//         })
//       );
//     }
//   }
// }