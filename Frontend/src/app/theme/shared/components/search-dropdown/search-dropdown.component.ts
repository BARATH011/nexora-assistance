// search-dropdown.component.ts
import { Component, Input, Output, EventEmitter, HostListener, ElementRef, QueryList, ViewChildren } from '@angular/core';
import { ApiService } from 'src/app/_services/api.service';

@Component({
  selector: 'app-search-dropdown',
  templateUrl: './search-dropdown.component.html',
  styleUrls: ['./search-dropdown.component.scss']
})
export class SearchDropdownComponent {
  @Input() items: any[] = []; // The list of items to display
  @Input() placeholder: string = 'Search...'; // Placeholder text
  @Output() itemSelected: EventEmitter<any> = new EventEmitter<any>(); // Emit the selected item
  
  searchText: string = ''; // Holds the search text
  dropdownOpen: boolean = false;
  selectedIndex: number = -1;
  @ViewChildren('searchResult', { read: ElementRef })
  searchResultElements!: QueryList<ElementRef>;
  searchInterval: any;
  searchWidth: number = 0;
  searchWidthString: string;

   // constructor
   constructor(
    private apiService: ApiService,
     
  ) {
    
  }
  ngOnInit() {
    this.getSearchItem();
  }
  // life cycle event
  getSearchItem() {
  const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
  const userId = currentUser?.data?.user?.id;
  if (!userId) return;
  this.apiService.get('usersmenuaccess/' + userId).subscribe((access: any) => {
    console.log('SEARCH USER ACCESS:', access.data);
    const ids = new Set<number>();
    const collect = (menus: any[]) => {
      menus?.forEach(menu => {
        // if (menu.menu_id) ids.add(Number(menu.menu_id));
        // if (menu.id) ids.add(Number(menu.id));
        if (
            menu.menu_id &&
            (
              menu.is_list === true
              // menu.is_addnew === true ||
              // menu.is_edit === true ||
              // menu.is_view === true ||
              // menu.is_fullaccess === true
            )
          ) {
            ids.add(Number(menu.menu_id));
          }
        if (menu.submenu?.length) collect(menu.submenu);
      });
    };
    collect(access.data || []);
    this.apiService.get('menusettings/getAll').subscribe((data: any) => {
      this.items = (data.data || []).filter((item: any) => ids.has(Number(item.id)));
    }, error => console.error('Error fetching menu data', error));
  }, error => console.error('Error fetching user menu access', error));
}

  onItemSelect(item: any) {
    this.itemSelected.emit(item);
    this.dropdownOpen = false;
    this.searchText = '';
    this.searchOff();
  }

  toggleDropdown() {
    this.dropdownOpen = true;
  }

  filterItems(): any[] {
    if (!this.searchText) return this.items;
    const q = this.searchText.toLowerCase();
    return this.items.filter(item =>
      (item.title || '').toLowerCase().includes(q) ||
      (item.url || '').toLowerCase().includes(q)
    );
  }

  resolveItemCategory(item: any): 'Reports' | 'Transactions' | 'Masters' | 'Menus' {
    const u = String(item?.url || '').toLowerCase();
    const t = String(item?.title || '').toLowerCase();
    if (u.includes('report') || t.includes('report')) return 'Reports';
    if (
      u.includes('sales') || u.includes('purchase') || u.includes('finance') ||
      u.includes('payment') || u.includes('material') || u.includes('production') ||
      u.includes('approval') || t.includes('invoice') || t.includes('order') ||
      t.includes('quotation') || t.includes('journal') || t.includes('transfer')
    ) {
      return 'Transactions';
    }
    if (
      u.includes('masters') || u.includes('settings') || u.includes('users') ||
      t.includes('master') || t.includes('partner') || t.includes('warehouse') ||
      t.includes('item') || t.includes('employee') || t.includes('branch')
    ) {
      return 'Masters';
    }
    return 'Menus';
  }

  resolveItemIcon(item: any): string {
    const cat = this.resolveItemCategory(item);
    if (cat === 'Reports') return 'feather icon-pie-chart';
    if (cat === 'Transactions') return 'feather icon-file-text';
    if (cat === 'Masters') return 'feather icon-database';
    return 'feather icon-compass';
  }

  get groupedResults(): { label: string; items: { item: any; flatIndex: number }[] }[] {
    const filtered = this.filterItems();
    const order: ('Menus' | 'Transactions' | 'Reports' | 'Masters')[] = ['Menus', 'Transactions', 'Reports', 'Masters'];
    const buckets: Record<string, any[]> = { Menus: [], Transactions: [], Reports: [], Masters: [] };
    for (const item of filtered) {
      buckets[this.resolveItemCategory(item)].push(item);
    }
    let idx = 0;
    const groups: { label: string; items: { item: any; flatIndex: number }[] }[] = [];
    for (const label of order) {
      if (buckets[label].length > 0) {
        groups.push({
          label,
          items: buckets[label].map(item => ({ item, flatIndex: idx++ }))
        });
      }
    }
    return groups;
  }

  get flatFilteredItems(): any[] {
    return this.groupedResults.reduce((acc: any[], g) => acc.concat(g.items.map(x => x.item)), []);
  }

    onSearchTextChange(): void {
      const results = this.flatFilteredItems;

      this.selectedIndex = results.length > 0 ? 0 : -1;
      this.dropdownOpen = true;
    }

    onSearchKeydown(event: KeyboardEvent): void {
      const results = this.flatFilteredItems;

      switch (event.key) {

        case 'ArrowDown':
          event.preventDefault();

          if (!results.length) return;

          this.dropdownOpen = true;

          this.selectedIndex =
            this.selectedIndex < results.length - 1
              ? this.selectedIndex + 1
              : 0;

          this.scrollSelectedResult();
          break;

        case 'ArrowUp':
          event.preventDefault();

          if (!results.length) return;

          this.dropdownOpen = true;

          this.selectedIndex =
            this.selectedIndex <= 0
              ? results.length - 1
              : this.selectedIndex - 1;

          this.scrollSelectedResult();
          break;

        case 'Enter':
          if (!this.dropdownOpen || !results.length) return;

          event.preventDefault();

          const index = this.selectedIndex >= 0
            ? this.selectedIndex
            : 0;

          this.onItemSelect(results[index]);
          break;

        case 'Escape':
          this.dropdownOpen = false;
          this.selectedIndex = -1;
          break;
      }
      
    }

    scrollSelectedResult(): void {
      const selectedElement =
        this.searchResultElements?.get(this.selectedIndex)?.nativeElement;

      selectedElement?.scrollIntoView({
        block: 'nearest'
      });
    }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: MouseEvent) {
    const targetElement = event.target as HTMLElement;
    if (targetElement && !targetElement.closest('.dropdown')) {
      this.dropdownOpen = false;
      this.selectedIndex = -1;
    }
  }

  
  searchOn() {
    document.querySelector('#main-search').classList.add('open');
    this.searchInterval = setInterval(() => {
      if (this.searchWidth >= 170) {
        clearInterval(this.searchInterval);
        // return false;
      }
      this.searchWidth = this.searchWidth + 30;
      this.searchWidthString = this.searchWidth + 'px';
    }, 30);
  }

  searchOff() {
    this.dropdownOpen = false;
    this.searchText = '';
    
    this.searchInterval = setInterval(() => {
      if (this.searchWidth <= 0) {
        document.querySelector('#main-search').classList.remove('open');
        clearInterval(this.searchInterval);
        // return false;
      }
      this.searchWidth = this.searchWidth - 30;
      this.searchWidthString = this.searchWidth + 'px';
    }, 30);
  }
}