import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-select-source-items',
  templateUrl: './select-source-items.component.html',
  styleUrls: ['./select-source-items.component.scss']
})
export class SelectSourceItemsComponent implements OnInit {
  @Input() items: any[] = [];
  @Input() title: string = 'Select Items';
  @Input() usedLabel: string = 'Already Converted';
  @Input() availableLabel: string = 'Available';
  @Input() currencySymbol: string = '';
  @Input() displayMode: 'full' | 'simple' = 'full';
  @Input() documentNo: string = '';

  @Output() itemsSelected = new EventEmitter<any[]>();

  selectedIds: { [key: string]: boolean } = {};

  // --- new: search + pagination state ---
  searchTerm: string = '';
  currentPage: number = 1;
  itemsPerPage: number = 50;
  itemsPerPageOptions = [25, 50, 75, 100];

  constructor(public modalRef: NgbActiveModal) { }

  ngOnInit(): void {
    this.items.forEach(item => {
      this.selectedIds[item.id] = false;
    });
  }

   get visibleColumnCount(): number {
    return this.displayMode === 'simple' ? 4 : 7;
  }

  isDisabled(item: any): boolean {
    const remaining = parseFloat(item.available_for_credit_qty) || 0;
    return remaining <= 0;
  }

  formatPrice(value: any): string {
    const num = parseFloat(value) || 0;
    return num.toFixed(2);
  }

  toggle(item: any): void {
    if (this.isDisabled(item)) return;
    this.selectedIds[item.id] = !this.selectedIds[item.id];
  }

  areAnySelected(): boolean {
    return this.items.some(item => this.selectedIds[item.id]);
  }

  confirmSelection(): void {
    const selected = this.items.filter(item => this.selectedIds[item.id] && !this.isDisabled(item));
    if (selected.length === 0) return;
    this.itemsSelected.emit(selected);
    this.modalRef.close();
  }

  cancel(): void {
    this.modalRef.dismiss();
  }

  // --- new: search filtering ---
  get filteredItems(): any[] {
    if (!this.searchTerm.trim()) {
      return this.items;
    }
    const term = this.searchTerm.toLowerCase().trim();
    return this.items.filter(item =>
      (item.item_no && item.item_no.toLowerCase().includes(term)) ||
      (item.item_name && item.item_name.toLowerCase().includes(term))
    );
  }

  // --- new: pagination ---
  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredItems.length / this.itemsPerPage));
  }

  get pagedItems(): any[] {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    return this.filteredItems.slice(start, start + this.itemsPerPage);
  }

  onSearchChange(): void {
    this.currentPage = 1;
  }

  changePageSize(event: any): void {
    this.itemsPerPage = parseInt(event.target.value, 10);
    this.currentPage = 1;
  }

  firstPage(): void {
    this.currentPage = 1;
  }

  prevPage(): void {
    if (this.currentPage > 1) this.currentPage--;
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) this.currentPage++;
  }

  lastPage(): void {
    this.currentPage = this.totalPages;
  }

  // --- new: select-all (only affects enabled/available rows on current page) ---
  isAllSelected(): boolean {
    const selectable = this.pagedItems.filter(item => !this.isDisabled(item));
    if (selectable.length === 0) return false;
    return selectable.every(item => this.selectedIds[item.id]);
  }

  toggleAll(event: any): void {
    const checked = event.target.checked;
    this.pagedItems.forEach(item => {
      if (!this.isDisabled(item)) {
        this.selectedIds[item.id] = checked;
      }
    });
  }
}