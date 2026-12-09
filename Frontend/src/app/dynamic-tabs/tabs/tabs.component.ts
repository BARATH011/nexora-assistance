import {
  Component,
  TemplateRef,
  ViewChild,
  ViewContainerRef,
  Type,
  AfterViewInit,
  Injector,
  ComponentFactoryResolver,
} from '@angular/core';
import { Router } from '@angular/router';
import { RouteResolverService } from 'src/app/_services/route-resolver.service';
import { TabService } from 'src/app/_services/tab.service';
import DashboardComponent from 'src/app/demo/dashboard/dashboard.component';

@Component({
  selector: 'app-tabs',
  templateUrl: './tabs.component.html',
  styleUrls: ['./tabs.component.scss'],
})
export class TabsComponent implements AfterViewInit {
  @ViewChild('tabContainer', { read: ViewContainerRef }) tabContainer!: ViewContainerRef;

   
  private isViewInitialized = false; // Track whether the view is initialized
 
  //addpartner: Type<any> = AddpartnerComponent;
  // Dynamically create the component

  // Pass inputs
  item_id: number;


  tabs: {
    state: any; id: number; title: string; component: any, routeUrl: any, is_default?: number, item_id?: number 
}[] = [
    { state:{}, id: 1, title: 'Dashboard', component: DashboardComponent, routeUrl: '/dashboard', is_default: 1 },
    // { id: 2, title: 'Department', component: DepartmentsComponent, routeUrl: 'masters/departments' },
    // { id: 3, title: 'Sales Enquiry', component: EnquiryComponent, routeUrl: 'sales/enquiry' },
  ];
  activeTab: any = { id: '', title: '', routeUrl: '', item_id: '' };
  activeTabId: number = 1; // Tracks the active tab's ID
  tabCounter: number = 2; // Unique ID for each tab
  maxTabs: number = 10; // Limit the number of tabs to 8
  currentComponent: Type<any>;
  selectedComponet: Type<any>;
  constructor(private router: Router,
    public tabService: TabService,
    private routeResolverService: RouteResolverService,
    private componentFactoryResolver: ComponentFactoryResolver,

    private viewContainerRef: ViewContainerRef,
    private injector: Injector,
  ) { }
  ngAfterViewInit(): void {
    this.isViewInitialized = true; // Mark view as initialized
    console.log('tabContainer is ready:', this.tabContainer); 
  }

  async selectTab(tab: any) {
    // let tab = this.tabs[index].component;
    console.log("tab::::::", tab)
    // if (tab instanceof TemplateRef) {
    //   // Render TemplateRef
    //   this.tabContainer.createEmbeddedView(tab, '');
    // } else if (tab instanceof Type) {
    //   // Render Component directly
    //   const componentRef = this.tabContainer.createComponent(tab, {
    //     injector: this.injector,
    //   });
    //   if (tab) {
    //     Object.assign(componentRef.instance, tab);
    //   }
    // } else {
    //   console.error('Invalid content type for tab:', tab);
    // }

    // Save the current tab's state
    const currentTabId = this.activeTabId;
    // const currentComponentInstance = tab?.component?.instance;

    // if (currentComponentInstance) {
    //   this.tabService.setState(currentTabId, currentComponentInstance.getState());
    // }

    // // // Load the next tab's component if not already loaded
    // if (!tab?.component) {
    //   const routeUrl = tab?.routeUrl;
    //   const component = await this.routeResolverService.getComponentFromRoute(routeUrl);
    //   tab.component = component;
    // }

    // // // Restore state for the newly selected tab
    const selectedTabId = tab.id;
    // const selectedComponentInstance = tab?.component?.instance;

    // if (selectedComponentInstance) {
    //   const restoredState = this.tabService.getState(selectedTabId);
    //   selectedComponentInstance.restoreState(restoredState);
    // }
    this.activeTab = tab;
    //this.activeTab = index;
    this.activeTabId = selectedTabId;
    //this.renderTab(tab);
    this.item_id = tab.item_id;
  }


  // Close a tab
  closeTab(index: number, event: MouseEvent): void {
    event.stopPropagation(); // Prevent click propagation
    this.tabs.splice(index, 1);
    if (this.activeTab >= this.tabs.length) {
      this.activeTab = this.tabs.length - 1; // Adjust active tab
    }
  }


  async addTab(title: string, component: any, routeUrl: any, item_id: number) {

    // Check if the maximum number of tabs is reached
    if (this.tabs.length >= this.maxTabs) {
      alert('Maximum of ' + this.maxTabs + ' tabs allowed.');
      return;
    }

    const existingTabIndex = this.tabs.findIndex((tab) => tab.routeUrl === routeUrl);
    if (existingTabIndex !== -1) {
      // this.activeTab = existingTabIndex; // Switch to existing tab
      this.activeTabId = this.tabs.length ? this.tabs[existingTabIndex].id : 0;
      if (!this.tabs[existingTabIndex].component) {
        let routeUrl = this.tabs[existingTabIndex].routeUrl;
        const component = await this.routeResolverService.getComponentFromRoute(routeUrl);
        this.tabs[existingTabIndex].component = component;
        // this.renderTab(this.tabs[existingTabIndex]);
      }
      this.selectTab(this.tabs[existingTabIndex]);
    } else {
      //  const component = await this.loadComponent(componentName);
      const component = await this.routeResolverService.getComponentFromRoute(routeUrl);
      const newId = this.tabCounter;
      const newTab = { id: newId, title, component, routeUrl, state: this.tabService.getState(newId) || {}, item_id: item_id };
      this.tabs.push(newTab);
      this.activeTab = this.tabs.length - 1; // Set new tab as active
      this.activeTabId = newId; // Make the new tab active
      this.tabCounter++;
      console.log("this.tabs:", this.tabs)
      this.tabService.saveTabs(this.tabs);
      // this.router.navigate([routeUrl]);
      // this.renderTab(newTab);
      this.selectTab(newTab);
    }
    this.selectedComponet = component
  }

  async closeTab1(tabId: number) {
    // event.stopPropagation(); // Prevent click propagation

    const closedT = this.tabs.find((tab) => tab.id === tabId);
    // if (!closedT) {
    //   console.error(`Tab at index ${closedT} does not exist.`);
    //   return;
    // }
   
    const index = this.tabs.findIndex((tab) => tab.id === tabId);
    if (index !== -1) {
      this.tabs.splice(index, 1);

      if (this.activeTabId === tabId) {
        // Reset active tab to the first one or null
        this.activeTab = this.tabs[this.tabs.length - 1];
        this.activeTabId = this.tabs.length ? this.activeTab.id : null;
        if (this.activeTabId) {
          this.tabService.saveTabs(this.tabs);
          //this.renderTab(this.activeTab);
        }
      }

    }
    //  if (closedT) {
    //   const component = await this.routeResolverService.getComponentFromRoute(closedT.routeUrl);
    //   closedT.component = component;

    //   const componentRef = this.viewContainerRef.createComponent(closedT.component, {
    //     injector: this.injector,
    //   });

    //   if (componentRef) {
    //     const componentInstance = componentRef.instance;

    //     if (componentInstance && typeof (componentInstance as any).resetModel === 'function') {
    //       (componentInstance as any).resetModel();
    //     } else {
    //       console.error('resetModel function is not defined on the component instance.');
    //     }
    //   } else {
    //     console.error(`Component at tab index ${closedT} is not defined.`);
    //   }
    // }
  }
  // openAddPartnerTab(itemId: number) {
  //   // Clear previous contents
  //   //this.tabContainer.clear();

  //   // Dynamically create the component
  //   const componentFactory = this.componentFactoryResolver.resolveComponentFactory(AddpartnerComponent);
  //   const componentRef: ComponentRef<AddpartnerComponent> = this.tabContainer.createComponent(componentFactory);

  //   // Pass input to the component
  //   componentRef.instance.itemId = itemId;
  // }
  onItemIdChanged(newItemId: string) {
    console.log('itemId changed in child:', newItemId);
    this.activeTab.item_id = newItemId;
  }

  createInjector(tab: any): Injector {
    return Injector.create({
      providers: [
        { provide: 'tabState', useValue: tab.state || {} },
      ],
      parent: this.injector,
    });
  }

  saveState(tabId: number, state: any) {
    const tab = this.tabs.find((tab) => tab.id === tabId);
    if (tab) {
      tab.state = state; // Save the state in the tab
    }
  }

  getState(tabId: number): any {
    const tab = this.tabs.find((tab) => tab.id === tabId);
    return tab ? tab.state : null; // Retrieve the state for the tab
  }

  openCity(evt, cityName) {
    var i, tabcontent, tablinks;
    tabcontent = document.getElementsByClassName("tabcontent");
    for (i = 0; i < tabcontent.length; i++) {
      tabcontent[i].style.display = "none";
    }
    tablinks = document.getElementsByClassName("tablinks");
    for (i = 0; i < tablinks.length; i++) {
      tablinks[i].className = tablinks[i].className.replace(" active", "");
    }
    document.getElementById(cityName).style.display = "block";
    evt.currentTarget.className += " active";
  }
}
