import { Component, OnInit, Input } from '@angular/core';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { FormBuilder, FormGroup } from '@angular/forms';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { TabService } from 'src/app/_services/tab.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { ItemUpdateService } from 'src/app/_services/item-update.service';
import { AdditemComponent } from 'src/app/masters/items/additem/additem.component';
@Component({
  selector: 'app-supplier-moving-report',
  templateUrl: './supplier-moving-report.component.html',
  styleUrl: './supplier-moving-report.component.scss'
})
export class SupplierMovingReportComponent implements OnInit {
  imageUrl: any = "../../assets/images/haima_header.png";

  private destroy$ = new Subject<void>();

  rowBtnConfig = [];

  tableHeaders = [
    { key: 's_no', display: 'SNO' },
    { key: 'item_group_name', display: 'ITEM GROUP NAME' },
    { key: 'brand_name', display: 'BRAND' },
    { key: 'supplier_name', display: 'SUPPLIER NAME' },
    { key: 'model_no', display: 'MODEL NO' },
    // { key: 'item_no', display: 'ITEM NO' },
    {
      key: 'item_no',
      display: 'ITEM NO',
      format: 'view',
      cellClass: () => 'item-no-view-cell',
      onclick: (item: any) => this.viewItemDetails(item)
    },
    { key: 'item_name', display: 'ITEM NAME' },
    { key: 'instock', display: 'INSTOCK', format: 'numberFormat' },
    { key: 'committed', display: 'COMMITTED', format: 'numberFormat' },
    { key: 'avail_stock', display: 'AVAIL STOCK', format: 'numberFormat' },
    { key: 'ordered', display: 'ORDERED', format: 'numberFormat' },
    { key: 'sailing_qty', display: 'SAILING QTY', format: 'numberFormat' },
    { key: 'total_stock', display: 'TOTAL STOCK', format: 'numberFormat' },
    { key: 'ready_stock', display: 'READY STOCK', format: 'numberFormat' },
    { key: 'last_3_months_moving', display: 'LAST 3 MONTHS MOVING', format: 'numberFormat' },
    { key: 'last_6_months_moving', display: 'LAST 6 MONTHS MOVING', format: 'numberFormat' }
  ];

  options = { excel: true, title: 'Supplier Moving Report', is_grandTotal: true };
  dataList: any = [];
  public userPermissions: any = {};
  enableFlg: number = 0;
  filterForm: FormGroup;
  current_date = new Date();
  dateError: string = '';
  fromDate: any;
  toDate: any;
  
  // Dropdown lists
  item_groups_list: any = [];
  brand_list: any = [];
  supplier_list: any = [];
  
  // Selected values
  selectedSupplier: any = null;
  selectedItem: any = null;
  isLoading: boolean = false;

  showHelp = false;

  reportNotes: string[] = [
    'This report shows stock inventory levels, replenishment pipeline, and movement velocity grouped by supplier, brand, and item group.',
    'Stock figures provide end-to-end visibility: physical In-Stock, Committed to sales orders, Available stock, Ordered from suppliers, and Sailing (in-transit) quantities.',
    'The "Last 3 Months Moving" and "Last 6 Months Moving" columns calculate the consumption/sales movement velocity of each item over the previous 3-month and 6-month windows.',
    'Click on an Item No link to open and view the item master details.',
    'Filters are available by Date range, Item Group, Brand, Supplier, and Item No.'
  ];

  columnGuide = [
    {
      column: 'SNO',
      source: 'System generated',
      explanation: 'Sequential serial number of the item row.'
    },
    {
      column: 'ITEM GROUP NAME',
      source: 'Item master / Group',
      explanation: 'The category or group classification to which the item belongs.'
    },
    {
      column: 'BRAND',
      source: 'Brand master',
      explanation: 'The manufacturer or brand name of the item.'
    },
    {
      column: 'SUPPLIER NAME',
      source: 'Business partner master',
      explanation: 'The primary supplier or vendor associated with the item.'
    },
    {
      column: 'MODEL NO',
      source: 'Item master',
      explanation: 'The model number or manufacturer part identifier.'
    },
    {
      column: 'ITEM NO',
      source: 'Item master',
      explanation: 'The unique SKU / Item code. Click it to view item details.'
    },
    {
      column: 'ITEM NAME',
      source: 'Item master',
      explanation: 'The descriptive name of the item.'
    },
    {
      column: 'INSTOCK',
      source: 'Inventory records',
      explanation: 'Current physical quantity physically stored in warehouses.'
    },
    {
      column: 'COMMITTED',
      source: 'Sales orders',
      explanation: 'Stock quantity reserved/committed for open, unfulfilled sales orders.'
    },
    {
      column: 'AVAIL STOCK',
      source: 'Calculated (InStock - Committed)',
      explanation: 'Net stock free and available for immediate sale or dispatch.'
    },
    {
      column: 'ORDERED',
      source: 'Purchase orders',
      explanation: 'Quantity currently placed on open purchase orders (LPO) with suppliers.'
    },
    {
      column: 'SAILING QTY',
      source: 'Shipping / Goods in transit',
      explanation: 'Quantity currently shipped and in-transit (sailing) from overseas or external suppliers.'
    },
    {
      column: 'TOTAL STOCK',
      source: 'Calculated (InStock + Ordered + Sailing Qty)',
      explanation: 'Total inventory pipeline visibility including on-hand and incoming shipments.'
    },
    {
      column: 'READY STOCK',
      source: 'Inventory calculation',
      explanation: 'Quantity confirmed ready for sale and customer delivery.'
    },
    {
      column: 'LAST 3 MONTHS MOVING',
      source: 'Sales / Stock issues',
      explanation: 'Total units sold or consumed across all transactions during the last 3 months.'
    },
    {
      column: 'LAST 6 MONTHS MOVING',
      source: 'Sales / Stock issues',
      explanation: 'Total units sold or consumed across all transactions during the last 6 months.'
    }
  ];

  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @Input() state: any;
  companyPDF: any;

  constructor(
    private apiService: ApiService,
    private fb: FormBuilder,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService,
    private tabService: TabService,
    private mService: NgbModal,
    private itemUpdateService: ItemUpdateService
  ) {
    let companyPDF = this.tabService.getCompanyPDFheaderfooter();
    if(companyPDF) {
      this.imageUrl = companyPDF.pdf_header;
    }
    
    const lastMonth = new Date();
    lastMonth.setDate(lastMonth.getDate() - 30);
    this.fromDate = lastMonth.toISOString().slice(0, 10);
    this.toDate = this.current_date.toISOString().slice(0, 10);
    
    this.filterForm = this.fb.group({
      fromDate: [this.fromDate],
      toDate: [this.toDate],
      item_group_id: [''],
      brand_id: [''],
      supplier_id: [''],
      supplier_name: [''],
      item_id: [''],
      item_no: ['']
    });
  }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title || 'Supplier Moving Report';
    this.getDropdownData();

    this.itemUpdateService.itemUpdated
      .pipe(takeUntil(this.destroy$))
      .subscribe(payload => this.patchItemInReport(payload));
  }

  // Replaces refreshReportSilently() — no backend call at all
  patchItemInReport(payload: any): void {
    const row = this.dataList.find((r: any) => r.item_id === payload.item_id);
    if (!row) return; // item isn't shown in the currently loaded report — nothing to do

    if (payload.item_no !== undefined) row.item_no = payload.item_no;
    if (payload.msdc !== undefined) row.model_no = payload.msdc;
    if (payload.name !== undefined) row.item_name = payload.name;

    if (payload.item_group_id !== undefined) {
      const grp = this.item_groups_list.find((g: any) => g.id == payload.item_group_id);
      if (grp) row.item_group_name = grp.name;
    }
    if (payload.manufacturer_id !== undefined) {
      const brand = this.brand_list.find((b: any) => b.id == payload.manufacturer_id);
      if (brand) row.brand_name = brand.name;
    }
    if (payload.p_prefered_vendor_id !== undefined) {
      const sup = this.supplier_list.find((s: any) => s.id == payload.p_prefered_vendor_id);
      if (sup) row.supplier_name = sup.name;
    }

    // New array reference so app-data-table's ngOnChanges picks up the update
    this.dataList = [...this.dataList];
  }

  // ⬅ NEW
  refreshReportSilently(): void {
    const filters = this.filterForm.value;
    this.apiService.post('reports/supplier-moving-report', filters)
      .pipe(takeUntil(this.destroy$))
      .subscribe((data: any) => {
        this.dataList = data.data || [];
      });
  }

  viewItemDetails(item: any): void {
    if (!item.item_id) return;
    this.tabService.changeMenuType(
      'Edit Item - ' + item.item_no,
      AdditemComponent,
      'masters/items/edit',     // static, like the customer aging one
      item.item_id,
      14
    );
  }

  getDropdownData() {
    this.loadingService.show();
    this.apiService.get('items/getDropdownData')
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (data: any) => {
          const dataList = data.data;
          this.item_groups_list = dataList?.item_groups_list || [];
          this.brand_list = dataList?.manufacturers_list || [];
          // Get suppliers from business partner
          this.getSupplierList();
          this.loadingService.hide();
        },
        error => {
          console.error('Error fetching dropdown data:', error);
          this.loadingService.hide();
        }
      );
  }

  getSupplierList() {
    this.apiService.get('common/getDropdownData')
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (data: any) => {
          const dataList = data.data;
          this.supplier_list = dataList?.supplier_list || [];
        },
        error => {
          console.error('Error fetching supplier list:', error);
        }
      );
  }

  clearSupplier(): void {
    this.selectedSupplier = null;
    this.filterForm.patchValue({
      supplier_id: '',
      supplier_name: ''
    });
  }

  clearItem(): void {
    this.selectedItem = null;
    this.filterForm.patchValue({
      item_id: '',
      item_no: ''
    });
  }

  // Open Supplier Modal
  openSupplierModal(): void {
    const modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    
    const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.partner_type = "supplier_vendor";
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      if (item && item.id) {
        this.selectedSupplier = item;
        this.filterForm.patchValue({
          supplier_id: item.id,
          supplier_name: item.name
        });
      }
      modalRef.close();
    });
  }

  // Open Item Modal
  openItemModal(): void {
    const modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    
    const modalRef = this.mService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.item_listed = 0; // All items
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      if (item && item.id) {
        this.selectedItem = item;
        this.filterForm.patchValue({
          item_id: item.id,
          item_no: item.item_no
        });
      }
      modalRef.close();
    });
  }

  // On Item Group Change
  onItemGroupChange(event: any) {
    console.log('Item Group changed:', event);
  }

  validateDates() {
    const fromDate = new Date(this.filterForm.value.fromDate);
    const toDate = new Date(this.filterForm.value.toDate);
    this.dateError = '';

    if (toDate < fromDate) {
      this.dateError = 'To Date must be greater than or equal to the From date.';
      return false;
    }
    return true;
  }

  applyFilters(filterForm: FormGroup): void {
    if (!this.validateDates()) {
      return;
    }

    const filters = filterForm.value;
    this.isLoading = true;
    this.loadingService.show();
    
    this.apiService.post('reports/supplier-moving-report', filters)
      .pipe(takeUntil(this.destroy$))
      .subscribe(
          (data: any) => {
            this.isLoading = false;
            this.enableFlg = 1;
            this.dataList = data.data || [];
            this.loadingService.hide();
          },
            error => {
              this.isLoading = false;
              console.error('Error applying filters:', error);
              this.loadingService.hide();
            }
      );
  }

 resetFilters(): void {
  const lastMonth = new Date();
  lastMonth.setDate(lastMonth.getDate() - 30);
  this.fromDate = lastMonth.toISOString().slice(0, 10);
  this.toDate = this.current_date.toISOString().slice(0, 10);

  this.filterForm.patchValue({
    fromDate: this.fromDate,
    toDate: this.toDate,
    item_group_id: '',
    brand_id: '',
    supplier_id: '',
    supplier_name: '',
    item_id: '',
    item_no: ''
  });
  this.dateError = '';
  this.enableFlg = 0;
  this.dataList = [];
  this.selectedSupplier = null;
  this.selectedItem = null;
}

  exportToExcel(): void {
    if (!this.dataList || this.dataList.length === 0) {
      alert('No data to export. Please apply filters first.');
      return;
    }

    const excelData = this.dataList.map((item: any, index: number) => {
      const row: any = {};
      this.tableHeaders.forEach(header => {
        let value = item[header.key];
        if (header.format === 'numberFormat') {
          value = this.formatNumber(value);
        } else {
          value = value !== null && value !== undefined ? value : '';
        }
        row[header.display] = value;
      });
      return row;
    });

    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(excelData);
    worksheet['!cols'] = this.tableHeaders.map(() => ({ wch: 20 }));

    const workbook: XLSX.WorkBook = {
      Sheets: { 'Supplier Moving Report': worksheet },
      SheetNames: ['Supplier Moving Report']
    };

    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    this.saveAsExcelFile(excelBuffer, 'SupplierMovingReport');
  }

  private saveAsExcelFile(buffer: any, fileName: string): void {
    const data: Blob = new Blob([buffer], { type: 'application/octet-stream' });
    FileSaver.saveAs(data, `${fileName}_${new Date().getTime()}.xlsx`);
  }

  printPreview(): void {
    const section = document.getElementById('printSection');
    if (section) {
      section.classList.remove('hide');
      const printWindow = window.open('', '', 'height=600,width=800');
      const clonedSection = section.cloneNode(true) as HTMLElement;
      
      const image = new Image();
      image.src = this.imageUrl;
      image.alt = 'Header Image';
      image.className = 'header-image';
      
      image.onload = () => {
        printWindow.document.write('<html><head><title>Print Preview</title>');
        printWindow.document.write(`<style>
          body { font-family: Arial, sans-serif; }
          .report-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
            border: 1px solid #000!important;
          }
          .report-table th,
          .report-table td {
            text-align: center;
            padding: 8px;
            border: 1px solid #000!important;
          }
          .report-table td.text-right {
            text-align: right;
          }
          .header-image {
            display: block;
            margin: 0 auto;
            width: 100%;
            max-width: 200px;
            height: auto;
          }
          .header {
            text-align: center;
            margin-bottom: 20px;
          }
        </style>`);
        printWindow.document.write('</head><body>');
        printWindow.document.write(clonedSection.outerHTML);
        printWindow.document.write('</body></html>');

        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
        section.classList.add('hide');
      };
    }
  }

  async exportToPDF(): Promise<void> {
    if (!this.dataList || this.dataList.length === 0) {
      alert('No data to export. Please apply filters first.');
      return;
    }

    const doc = new jsPDF('l', 'mm', 'a4');
    const headerImage = await this.fetchBase64(this.imageUrl);
    const pageWidth = doc.internal.pageSize.getWidth();
    const imageWidth = pageWidth;
    const imageHeight = 40;

    doc.addImage(headerImage, 'PNG', 0, 0, imageWidth, imageHeight);

    let startY = imageHeight + 10;
    doc.setFontSize(14);
    const title = `Supplier Moving Report (${this.formatDate(this.fromDate)} - ${this.formatDate(this.toDate)})`;
    doc.text(title, 10, startY);
    startY = startY + 5;

    const tableData = this.dataList.map((item: any, index: number) => [
      String(index + 1),
      item.item_group_name || '',
      item.brand_name || '',
      item.supplier_name || '',
      item.model_no || '',
      item.item_no || '',
      item.item_name || '',
      this.formatNumber(item.instock),
      this.formatNumber(item.committed),
      this.formatNumber(item.avail_stock),
      this.formatNumber(item.ordered),
      this.formatNumber(item.sailing_qty),
      this.formatNumber(item.total_stock),
      this.formatNumber(item.ready_stock),
      this.formatNumber(item.last_3_months_moving !== undefined ? item.last_3_months_moving : item.last_months_moving),
      this.formatNumber(item.last_6_months_moving)
    ]);

    const totals = [
      'Total',
      '',
      '',
      '',
      '',
      '',
      '',
      this.formatNumber(this.getTotal('instock')),
      this.formatNumber(this.getTotal('committed')),
      this.formatNumber(this.getTotal('avail_stock')),
      this.formatNumber(this.getTotal('ordered')),
      this.formatNumber(this.getTotal('sailing_qty')),
      this.formatNumber(this.getTotal('total_stock')),
      this.formatNumber(this.getTotal('ready_stock')),
      this.formatNumber(this.getTotal('last_3_months_moving') || this.getTotal('last_months_moving')),
      this.formatNumber(this.getTotal('last_6_months_moving'))
    ];

    (doc as any).autoTable({
      head: [['SNO', 'ITEM GROUP NAME', 'BRAND', 'SUPPLIER NAME', 'MODEL NO', 'ITEM NO', 'ITEM NAME', 'INSTOCK', 'COMMITTED', 'AVAIL STOCK', 'ORDERED', 'SAILING QTY', 'TOTAL STOCK', 'READY STOCK', 'LAST 3 MONTHS MOVING', 'LAST 6 MONTHS MOVING']],
      body: tableData,
      foot: [totals],
      startY: startY,
      styles: { fontSize: 5, overflow: 'linebreak' },
      columnStyles: {
        0: { cellWidth: 12 },
        1: { cellWidth: 26 },
        2: { cellWidth: 22 },
        3: { cellWidth: 26 },
        4: { cellWidth: 18 },
        5: { cellWidth: 18 },
        6: { cellWidth: 30 },
        7: { cellWidth: 20, halign: 'right' },
        8: { cellWidth: 20, halign: 'right' },
        9: { cellWidth: 20, halign: 'right' },
        10: { cellWidth: 20, halign: 'right' },
        11: { cellWidth: 20, halign: 'right' },
        12: { cellWidth: 20, halign: 'right' },
        13: { cellWidth: 20, halign: 'right' },
        14: { cellWidth: 25, halign: 'right' },
        15: { cellWidth: 25, halign: 'right' }
      },
      theme: 'grid',
      footStyles: { fillColor: [220, 220, 220], textColor: [0, 0, 0], fontStyle: 'bold' },
    });

    doc.save(`SupplierMovingReport_${this.fromDate}_to_${this.toDate}.pdf`);
  }

  getTotal(column: string): number {
    return this.dataList.reduce((sum: number, item: any) => sum + (Number(item[column]) || 0), 0);
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' });
  }

  formatNumber(value: any): string {
    if (value !== null && value !== undefined && !isNaN(Number(value))) {
      return parseFloat(value).toFixed(3);
    }
    return '0.000';
  }

  async fetchBase64(url: string): Promise<string> {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error('Error fetching image:', error);
      return '';
    }
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}