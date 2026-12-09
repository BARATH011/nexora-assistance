import {
  Component, AfterViewInit, Type, TemplateRef, ComponentFactoryResolver,
  Injector, ViewContainerRef, ViewChild, ViewChildren, ComponentRef,
  ElementRef, ChangeDetectorRef, HostListener
} from '@angular/core';
import { TabContentComponent } from './tab-content/tab-content.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { Router } from '@angular/router';
import { TabService } from 'src/app/_services/tab.service';
import { DepartmentsComponent } from '../masters/departments/departments.component';
import { UsersComponent } from '../masters/users/users.component';
import DashboardComponent from '../demo/dashboard/dashboard.component';
import { RouteResolverService } from '../_services/route-resolver.service';
import { EnquiryComponent } from '../sales/enquiry/enquiry.component';
import { AddpartnerComponent } from '../masters/businesspartner/addpartner/addpartner.component';
import { AlertService } from '../_services/alert.service';
import { ToastrService } from 'ngx-toastr';
import { Subject, takeUntil } from 'rxjs';
import { CopyToService } from '../_services/copy-to.service';

@Component({
  selector: 'app-dynamic-tabs',
  //  standalone: true,
  //  imports: [SharedModule],
  templateUrl: './dynamic-tabs.component.html',
  styleUrl: './dynamic-tabs.component.scss'
})
export class DynamicTabsComponent implements AfterViewInit {
  @ViewChild('tabContainer', { read: ViewContainerRef }) tabContainer: ViewContainerRef;
  // the horizontally-scrollable <ul> that holds the tab links
  @ViewChild('tabScroller') tabScroller!: ElementRef<HTMLElement>;

  // ── FIX #1: handle to the kebab wrapper element (scoped outside-click) ──
  //  The old handler used document.querySelector('.kebab-wrapper') which only
  //  matched the FIRST wrapper on the page; when the kebab is rendered inside
  //  the <ul> (as .kebab-nav-item) the check resolved to the wrong node and
  //  closed the dropdown on the same tick it opened.
  @ViewChild('kebabWrapper') kebabWrapper?: ElementRef<HTMLElement>;

  // left / right scroll-control visibility (only shown when the strip overflows)
  canScrollLeft = false;
  canScrollRight = false;

  // Pass inputs
  item_id: number;
  kebabOpen: boolean = false;

  // ── FIX #2: scoped outside-click handler ─────────────────────────────────
  private closeKebabHandler = (event: MouseEvent) => {
    if (!this.kebabOpen) { return; }
    const el = this.kebabWrapper?.nativeElement;
    if (el && !el.contains(event.target as Node)) {
      this.kebabOpen = false;
      this.cdr.markForCheck();
    }
  };

  tabs: {
    state: any; id: number; title: string; component: any, routeUrl: any,
    is_default?: number, item_id?: number, menuId?: number
  }[] = [
    { state: {}, id: 1, title: 'Dashboard', component: DashboardComponent, routeUrl: '/dashboard', is_default: 1, menuId: 2 },
  ];

  activeTab: any = { id: '', title: '', routeUrl: '', item_id: '' };
  activeTabId: number = 1; // Tracks the active tab's ID
  tabCounter: number = 2; // Unique ID for each tab
  maxTabs: number = 10; // Limit the number of tabs
  currentComponent: Type<any>;
  selectedComponet: Type<any>;
  tabInstances: Map<number, ComponentRef<any>> = new Map();
  private destroy$ = new Subject<void>();

  constructor(
    private router: Router,
    public tabService: TabService,
    private routeResolverService: RouteResolverService,
    private componentFactoryResolver: ComponentFactoryResolver,
    private alertService: AlertService,
    private toastr: ToastrService,
    private cdr: ChangeDetectorRef,
    private viewContainerRef: ViewContainerRef,
    private injector: Injector,
    private copyToService: CopyToService,
  ) { }

  ngOnInit(): void {
    // this.tabService.clearSavedTabs();
    this.tabs = [
      { state: {}, id: 1, title: 'Dashboard', component: DashboardComponent, routeUrl: '/dashboard', is_default: 1, menuId: 2 },
    ];

    // Restore saved tabs from localStorage
    let savedTabs = this.tabService.getSavedTabs();

    // never restore more than the ceiling (guards a corrupt / legacy store)
    if (savedTabs.length > this.maxTabs) {
      savedTabs = savedTabs.slice(0, this.maxTabs);
      this.tabService.saveTabs(savedTabs);
      // Note: original file 2 cleared storage entirely; we prefer trimming to preserve UX.
    }

    if (savedTabs.length > 0) {
      this.tabs = savedTabs;
      this.activeTab = this.tabs[0]; // Set the first tab as active
      let lastTab = this.tabs.reduce((mx, t) => Math.max(mx, t.id), 0);
      this.tabCounter = lastTab + 1;
      this.selectTab(this.activeTab);
    } else {
      this.selectTab(this.tabs[0]);
    }

    this.tabService.addTabObservable
      .pipe(takeUntil(this.destroy$)) // Automatically unsubscribe when component is destroyed
      .subscribe(tab => {
        this.addTab(tab.title, tab.component, tab.key, tab.item_id, tab.menuId);
      });

    document.addEventListener('click', this.closeKebabHandler);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    document.removeEventListener('click', this.closeKebabHandler);
    if (this.tabService) {
      this.tabService.setDynamicTabsComponent(null);
    }
  }

  goToDashboard(): void {
    if (this.tabs && this.tabs.length > 0) {
      const dashboard = this.tabs.find(t => t.is_default || t.routeUrl === '/dashboard') || this.tabs[0];
      if (dashboard) {
        this.activeTabId = dashboard.id;
        this.activeTab = dashboard;
        this.selectTab(dashboard);
        this.afterTabsChanged();
        this.cdr.detectChanges();
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  }

  ngAfterViewInit() {
    this.tabService.setDynamicTabsComponent(this);
    this.afterTabsChanged();
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    this.updateScrollButtons();
  }

  // ── reusable tab-store helpers ─────────────────────────────────────────────
  /** the number of open tabs (Dashboard included, mirroring the existing store) */
  getTabCount(): number {
    return this.tabs.length;
  }

  /** whether a tab for the given route/key is already open */
  hasTab(routeUrl: string): boolean {
    return this.tabs.some(t => t.routeUrl === routeUrl);
  }

  /** whether a brand-new tab may still be opened (reopening an existing one is always allowed) */
  canOpenNewTab(): boolean {
    return this.tabs.length < this.maxTabs;
  }

  hasClosableTabs(): boolean {
    return this.tabs.some(tab => !tab.is_default);
  }

  private notifyMaxTabs(): void {
    // use toastr for the inline limit warning (file 1);
    // fall back to alertService if you prefer the modal style (file 2).
    this.toastr.warning(
      `Maximum ${this.maxTabs} tabs can be opened at a time. Please close a tab to continue.`,
      'Tab limit reached'
    );
    // this.alertService.showAlert("Warning!", `Maximum of ${this.maxTabs} tabs allowed.`, "warning");
  }

  // ── FIX #3: toggle no longer relies on stopPropagation alone ──────────────
  //  We still call stopPropagation so the click doesn't bubble to any host
  //  listener, but the outside-click handler is now scoped so it won't fire
  //  incorrectly even if propagation is not stopped.
 toggleKebab(event: MouseEvent) {
  console.log('[kebab] before toggle, kebabOpen =', this.kebabOpen);
  event.stopPropagation();
  event.preventDefault();
  this.kebabOpen = !this.kebabOpen;
  console.log('[kebab] after toggle, kebabOpen =', this.kebabOpen);
  this.cdr.markForCheck();
}

  // ── FIX #4: keepTabId is optional; guard against undefined ────────────────
  //  Old code was called with no argument in some templates, making the
  //  filter drop every non-default tab (silent "close all"). Now if the id
  //  is missing we fall back to the current active tab.
  /** Close every tab except the active one (the default Dashboard tab always stays). */
  closeOthers(keepTabId?: number): void {
    this.kebabOpen = false;
    const keepId = (typeof keepTabId === 'number') ? keepTabId : this.activeTabId;

    // nothing to close if the only non-default tab is the one we're keeping
    if (!this.tabs.some(t => !t.is_default && t.id !== keepId)) {
      this.cdr.markForCheck();
      return;
    }

    this.alertService
      .showConfirm('Close other tabs?', 'Every tab except the current one will be closed.')
      .then(res => {
        if (!res?.isConfirmed) { return; }
        this.tabs = this.tabs.filter(t => t.is_default || t.id === keepId);
        this.tabService.saveTabs(this.tabs);
        const keep = this.tabs.find(t => t.id === keepId) || this.tabs[0];
        this.activeTab = keep;
        this.activeTabId = keep.id;
        this.selectTab(keep);
        this.afterTabsChanged();
        // ── FIX #5: run CD after the promise resolves (SweetAlert runs
        //  outside Angular's zone in some setups, so the view wouldn't refresh)
        this.cdr.detectChanges();
      });
  }

  closeAllTabs(): void {
    this.kebabOpen = false;
    if (!this.hasClosableTabs()) {
      this.cdr.markForCheck();
      return;
    }
    this.alertService
      .showConfirm('Close all tabs?', 'Every open tab will be closed and you will return to the Dashboard.')
      .then(res => {
        if (!res?.isConfirmed) { return; }
        this.tabs = this.tabs.filter(tab => tab.is_default);
        this.tabService.saveTabs(this.tabs);
        const dashboard = this.tabs[0];
        this.activeTabId = dashboard.id;
        this.activeTab = dashboard;
        this.selectTab(dashboard);
        this.afterTabsChanged();
        // ── FIX #5 (same reason as closeOthers) ──
        this.cdr.detectChanges();
      });
  }

  // ── tab-strip horizontal scrolling ────────────────────────────────────────
  /** step the strip left (-1) or right (+1) by ~70% of the visible width */
  scrollTabs(direction: -1 | 1): void {
    const s = this.tabScroller?.nativeElement;
    if (!s) { return; }
    s.scrollBy({ left: direction * Math.max(160, s.clientWidth * 0.7), behavior: 'smooth' });
  }

  /** recompute whether the ◀ / ▶ controls should be visible */
  updateScrollButtons(): void {
    const s = this.tabScroller?.nativeElement;
    if (!s) { return; }
    const max = s.scrollWidth - s.clientWidth;
    const left = s.scrollLeft > 1;
    const right = s.scrollLeft < max - 1;
    if (left === this.canScrollLeft && right === this.canScrollRight) { return; }
    this.canScrollLeft = left;
    this.canScrollRight = right;
    this.cdr.markForCheck();
  }

  /** bring the active tab into view inside the strip (never touches window scroll) */
  scrollActiveTabIntoView(): void {
    // one rAF so *ngFor has rendered the current tab set; direct scrollLeft
    // assignment lands even while a panel is display:none
    requestAnimationFrame(() => {
      const s = this.tabScroller?.nativeElement;
      if (!s) { return; }
      // locate the active <li> by index — deterministic, no wait on ngbNav's
      // `.active` class
      const idx = this.tabs.findIndex(t => t.id === this.activeTabId);
      const li = s.querySelectorAll<HTMLElement>('.nav-item')[idx];
      if (li) {
        const liR = li.getBoundingClientRect();
        const sR = s.getBoundingClientRect();
        if (liR.left < sR.left) {
          s.scrollLeft += (liR.left - sR.left) - 8;
        } else if (liR.right > sR.right) {
          s.scrollLeft += (liR.right - sR.right) + 8;
        }
      }
      this.updateScrollButtons();
    });
  }

  /** run after any add / close so the strip scroll position stays valid */
  private afterTabsChanged(): void {
    requestAnimationFrame(() => {
      const s = this.tabScroller?.nativeElement;
      if (s) {
        const max = Math.max(0, s.scrollWidth - s.clientWidth);
        if (s.scrollLeft > max) { s.scrollLeft = max; }
      }
      this.scrollActiveTabIntoView();
    });
  }

  async selectTab(tab: any) {
    // The default (Dashboard) tab must always open pinned to the top. Park the
    // window at the top BEFORE the outgoing tab is hidden so the browser has no
    // stale offset to restore when this tall tab's content re-appears (the tab
    // panels use display:none/block, which otherwise leaves scroll adrift).
    const goingToDefaultTab = !!tab?.is_default;
    if (goingToDefaultTab) {
      window.scrollTo({ top: 0, left: 0 });
    }

    // Save the current tab's state
    const currentTabId = this.activeTabId;
    const currentComponentInstance = tab?.component?.instance;
    if (currentComponentInstance && typeof currentComponentInstance.getState === 'function') {
      this.tabService.setState(currentTabId, currentComponentInstance.getState());
    }

    // Load the next tab's component if not already loaded
    if (!tab?.component) {
      const routeUrl = tab?.routeUrl;
      const component = await this.routeResolverService.getComponentFromRoute(routeUrl);
      tab.component = component;
    }

    // Restore state for the newly selected tab
    const selectedTabId = tab.id;
    const selectedComponentInstance = tab?.component?.instance;
    if (selectedComponentInstance && typeof selectedComponentInstance.restoreState === 'function') {
      const restoredState = this.tabService.getState(selectedTabId);
      selectedComponentInstance.restoreState(restoredState);
    }

    this.activeTab = tab;
    this.activeTabId = selectedTabId;

    if (goingToDefaultTab) {
      const snapTop = () => window.scrollTo({ top: 0, left: 0 });
      snapTop();
      requestAnimationFrame(() => { snapTop(); requestAnimationFrame(snapTop); });
    }

    this.scrollActiveTabIntoView();
  }

  // ── FIX #6: closeTab1 was comparing an object to a number and assigning
  //  a number back into `activeTab`. It corrupted active-tab state, which is
  //  why close looked like it "did nothing". Removed entirely — use closeTab(id).
  //  (Kept the name as a thin alias so any existing template binding still works.)
  closeTab1(index: number, event: MouseEvent): void {
    event.stopPropagation();
    const tab = this.tabs[index];
    if (!tab) { return; }
    this.closeTab(tab.id);
  }

  async addTab(title: string, component: any, routeUrl: any, item_id: number, menuId: number) {
    console.trace('[DynamicTabs] addTab called', { title, routeUrl, item_id, menuId, existingTabs: this.tabs.map(t => t.routeUrl) });

    // 1) already open → just activate it (allowed even when 10 tabs are open)
    //    EXCEPT when a Copy To seed is waiting for this exact route: that stale
    //    instance already ran its ngOnInit and will never re-consume a new seed,
    //    so drop it here and fall through to create a fresh one below.
    const existingIndex = this.tabs.findIndex((tab) => tab.routeUrl === routeUrl);
    if (existingIndex !== -1) {
      if (this.copyToService.peek()) {
        const staleId = this.tabs[existingIndex].id;
        this.tabs.splice(existingIndex, 1);
        this.tabService.saveTabs(this.tabs);
        this.tabService.removeState(staleId);
      } else {
        const existing = this.tabs[existingIndex];
        this.activeTabId = existing.id;
        if (!existing.component) {
          existing.component = await this.routeResolverService.getComponentFromRoute(routeUrl);
        }
        this.selectTab(existing);
        this.afterTabsChanged();
        return;
      }
    }

    // 2) new tab → enforce the ceiling
    if (!this.canOpenNewTab()) { this.notifyMaxTabs(); return; }

    const resolved = await this.routeResolverService.getComponentFromRoute(routeUrl);

    // Second check for race conditions (async resolution could have added a tab in the meantime)
    const raceIndex = this.tabs.findIndex((tab) => tab.routeUrl === routeUrl);
    if (raceIndex !== -1) {
      this.activeTabId = this.tabs[raceIndex].id;
      this.selectTab(this.tabs[raceIndex]);
      this.afterTabsChanged();
      return;
    }
    if (!this.canOpenNewTab()) { this.notifyMaxTabs(); return; }

    const newId = this.tabCounter;
    const newTab = {
      state: this.tabService.getState(newId) || {},
      id: newId,
      title,
      component: resolved,
      routeUrl,
      item_id: item_id,
      menuId: menuId
    };

    this.tabs.push(newTab);
    this.activeTabId = newId;
    this.tabCounter++;
    this.tabService.saveTabs(this.tabs);
    this.selectedComponet = resolved;
    this.selectTab(newTab);
    this.afterTabsChanged();
  }

  renderTab(tab: any): void {
    // console.log("tab:", tab)
    if (!this.tabContainer) {
      console.error('tabContainer is not ready to render content.');
      return;
    }

    // this.tabContainer.clear(); // Clear previous content
    if (tab.component instanceof TemplateRef) {
      // Render TemplateRef
      this.tabContainer.createEmbeddedView(tab.component, '');
    } else if (tab.component instanceof Type) {
      // Render Component
      const componentRef = this.tabContainer.createComponent(tab.component, {
        injector: this.injector,
      });
      if (tab.component) {
        Object.assign(componentRef.instance, tab.context);
        this.activeTabId = tab.id; // Make the new tab active
      }
    } else {
      console.error('Invalid content type for tab:', tab);
    }
  }

  // Method to remove a tab
  removeTab(id: number, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    const index = this.tabs.findIndex(tab => tab.id === id);

    if (index > -1) {
      this.tabs.splice(index, 1);
      this.tabService.saveTabs(this.tabs);
      this.tabService.removeState(id);
      // Adjust the active tab when the active tab is removed
      if (this.activeTabId === id) {
        this.activeTabId = this.tabs.length ? this.tabs[0].id : 0;
      }
      if (this.tabs.length === 0) {
        this.activeTabId = 0;
        this.activeTab = this.tabs[0];
        this.selectTab(this.activeTab);
      }
    }
  }

  async closeTab(tabId: number) {
    const index = this.tabs.findIndex((tab) => tab.id === tabId);
    if (index === -1) { return; }

    const wasActive = this.activeTabId === tabId;
    this.tabs.splice(index, 1);
    this.tabService.saveTabs(this.tabs);
    this.tabService.removeState(tabId);

    if (this.tabs.length === 0) {
      // the default Dashboard tab is normally uncloseable, so this only guards a
      // corrupt store — send the user back to the tab shell rather than a blank route
      this.activeTabId = 0;
      this.router.navigateByUrl('/dynamic-tabs');
      return;
    }

    if (wasActive) {
      // prefer the previous tab; fall back to the next one
      const neighbour = this.tabs[index - 1] || this.tabs[index] || this.tabs[0];
      this.activeTab = neighbour;
      this.activeTabId = neighbour.id;
      this.selectTab(neighbour);
    }
    this.afterTabsChanged();
  }

  onItemIdChanged(newItemId: string) {
    console.log('itemId changed in child:', newItemId);
    this.activeTab.item_id = newItemId;
  }

  createInjector(tab: any): Injector {
    return Injector.create({
      providers: [
        {
          provide: 'tabState', // Provide the tab state under the key 'tabState'
          useValue: tab.state, // Pass the state object for the tab
        },
      ],
      parent: this.injector, // Use the parent injector as the fallback for dependencies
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
}