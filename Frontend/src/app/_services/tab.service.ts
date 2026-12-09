import { Injectable, Injector, Type } from '@angular/core';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { DynamicTabsComponent } from 'src/app/dynamic-tabs/dynamic-tabs.component';
import { TabContentComponent } from 'src/app/dynamic-tabs/tab-content/tab-content.component';
import { DattaConfig } from 'src/app/app-config';
// import { RouteResolverService } from 'src/app/_services/route-resolver.service';

@Injectable({
  providedIn: 'root',
})
export class TabService {
  fileUrl = DattaConfig.fileUrl;
  private dynamicTabs: DynamicTabsComponent;
  tabs: {
    state: any; id: number; title: string; component: any; route: any; is_default?: number; item_id?: number; menuId: number;
  }[] = [];
  private tabStorageKey = 'openedTabs';
  private state = new Map<number, any>();
  private tabStates: { [id: number]: any } = {};
  private states: { [key: number]: any } = {};
  userMenuView: string;

  private addTabSubject = new Subject<{ title: string; component: Type<any>; key: string; item_id?: number; menuId?: number }>();
  addTabObservable = this.addTabSubject.asObservable();

  // NEW (from v2) — refresh-tab broadcast channel
  private refreshTabSubject = new Subject<string>();
  refreshTabObservable = this.refreshTabSubject.asObservable();

  constructor(
    private router: Router,
    // private routeResolverService: RouteResolverService,
    private injector: Injector,
  ) { }

  // ---------------------------------------------------------------------------
  //  State helpers
  // ---------------------------------------------------------------------------
  saveState(tabId: number, state: any) {
    this.states[tabId] = state;
  }

  setState(tabId: number, state: any) {
    this.state.set(tabId, state);
  }

  getState(tabId: number): any {
    return this.state.get(tabId);
  }

  removeState(tabId: number) {
    this.state.delete(tabId);
  }

  // ---------------------------------------------------------------------------
  //  Dynamic tab registration
  // ---------------------------------------------------------------------------
  // NEW (from v2) — guard against duplicate emissions for the same key
  private lastTabAdd: { key: string; time: number } | null = null;

  addTabToDynamicTabs(title: string, component: Type<any>, key: string, item_id: number = 0, menuId: number = 0) {
    const now = Date.now();
    if (this.lastTabAdd && this.lastTabAdd.key === key && (now - this.lastTabAdd.time) < 800) {
      console.warn('[TabService] Duplicate addTab suppressed for key:', key);
      return;
    }
    this.lastTabAdd = { key, time: now };
    this.addTabSubject.next({ title, component, key, item_id, menuId });
  }

  // NEW (from v2) — let consumers request a refresh of a given tab
  requestTabRefresh(key: string) {
    this.refreshTabSubject.next(key);
  }

  setDynamicTabsComponent(dynamicTabs: DynamicTabsComponent) {
    this.dynamicTabs = dynamicTabs;
  }

  closeTab(tabId: number) {
    if (this.dynamicTabs) {
      this.dynamicTabs.closeTab(tabId);
    }
  }

  navigateToDashboard(): void {
    const viewMode = this.getUserMenuView();
    if (viewMode === 'tabview') {
      if (this.router.url.includes('/dynamic-tabs')) {
        if (this.dynamicTabs) {
          this.dynamicTabs.goToDashboard();
        } else {
          this.addTabToDynamicTabs('Dashboard', null, '/dashboard');
        }
      } else {
        this.router.navigate(['/dynamic-tabs']).then(() => {
          setTimeout(() => {
            if (this.dynamicTabs) {
              this.dynamicTabs.goToDashboard();
            }
          }, 100);
        });
      }
    } else {
      if (this.router.url === '/dashboard') {
        window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      } else {
        this.router.navigate(['/dashboard']);
      }
    }
  }

  // ---------------------------------------------------------------------------
  //  Persistence
  // ---------------------------------------------------------------------------
  saveTabs(tabs: any[]): void {
    const cache = new Set();
    const tabsWithoutCircularReferences = JSON.stringify(tabs, (key, value) => {
      if (typeof value === 'object' && value !== null) {
        if (cache.has(value)) {
          return; // Skip circular references
        }
        cache.add(value);
      }
      return value;
    });

    localStorage.setItem(this.tabStorageKey, tabsWithoutCircularReferences);
  }

  getSavedTabs(): any[] {
    const savedTabs = localStorage.getItem(this.tabStorageKey);
    return savedTabs ? JSON.parse(savedTabs) : [];
  }

  clearTabs(): void {
    localStorage.removeItem(this.tabStorageKey);
  }

  clearSavedTabs() {
    localStorage.removeItem(this.tabStorageKey); // Remove stored tabs
  }

  // ---------------------------------------------------------------------------
  //  Menu-view / navigation
  // ---------------------------------------------------------------------------
  getUserMenuView(): string {
    this.userMenuView = localStorage.getItem('userMenuView');
    return this.userMenuView || 'menuview';
  }

  changeFormMenuType(parentComponent: any) {
    if (this.userMenuView == 'menuview') {
      parentComponent.route.params.subscribe((params) => {
        parentComponent.itemId = params['id'] || '';
        parentComponent.itemId
          ? parentComponent.setupEditMode(parentComponent.itemId)
          : parentComponent.setupAddMode();
      });
    } else if (this.userMenuView == 'tabview') {
      if (parentComponent.itemId == 0) parentComponent.setupAddMode();
      // parentComponent.handleItemIdChange();
    }
  }

  changeMenuType(title, compref, redirectUrl: string, item_id?: number, menuId?: number) {
    if (this.userMenuView == 'menuview') {
      this.router.navigateByUrl(redirectUrl);
    } else if (this.userMenuView == 'tabview') {
      this.addTabToDynamicTabs(title, compref, redirectUrl, item_id, menuId);
    }
  }

  async back(redirectUrl: string, tabId?: number) {
    if (this.userMenuView == 'menuview') {
      this.router.navigateByUrl(redirectUrl);
    } else if (this.userMenuView == 'tabview') {
      this.dynamicTabs.closeTab(tabId);
      const { RouteResolverService } = await import('./route-resolver.service');
      const component = await this.injector.get(RouteResolverService).getComponentFromRoute(redirectUrl);
      if (component) {
        this.addTabToDynamicTabs('', component, redirectUrl);
      }
    }
  }

  // ---------------------------------------------------------------------------
  //  Environment / config accessors
  // ---------------------------------------------------------------------------
  getEnableBranch(): any {
    let enable_branch = localStorage.getItem('enable_branch');
    return parseInt(enable_branch) || 0;
  }

  getDefaultBranch(): string {
    let default_company_id = localStorage.getItem('default_company_id');
    return default_company_id || '';
  }

  // Merged — safe try/catch + optional chaining (from v2), same return contract (from v1)
  getCompanyPDFheaderfooter(): any {
    let company_pdf: any = {};
    try {
      const companyInfoRaw = localStorage.getItem('company_info');
      if (!companyInfoRaw || companyInfoRaw === 'undefined') {
        return company_pdf;
      }
      const loginuserData = JSON.parse(companyInfoRaw);
      if (loginuserData?.pdf_header_file) {
        company_pdf.company_name = loginuserData.company_name || '';
        company_pdf.pdf_header = this.fileUrl + loginuserData.pdf_header_file;
        company_pdf.pdf_footer = this.fileUrl + loginuserData.pdf_footer_file;
      }
    } catch (error) {
      console.error('Error parsing company_info:', error);
    }
    return company_pdf;
  }

  getDefaultTaxCode(type: any = 'purchase'): string {
    let default_tax_code: any;
    if (type == 'purchase') {
      default_tax_code = localStorage.getItem('default_tax_code');
    } else if (type == 'sales') {
      default_tax_code = localStorage.getItem('default_sales_tax_code');
    }
    return default_tax_code || '';
  }

  getUserDetails(): any {
    const currentUser = localStorage.getItem('currentUser');
    let userData: any = {}; // Corrected type

    if (currentUser) {
      let loginuserData = JSON.parse(currentUser);
      userData = loginuserData.data.user;
      if (userData?.profile_url) {
        userData.profile_url = this.fileUrl + userData.profile_url; // Clean concatenation
      }
    }

    return userData;
  }
}