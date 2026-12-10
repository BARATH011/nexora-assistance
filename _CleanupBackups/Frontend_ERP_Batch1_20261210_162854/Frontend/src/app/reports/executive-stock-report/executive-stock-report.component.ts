import { Component, OnInit, Input, OnDestroy } from '@angular/core';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { FormBuilder, FormGroup, ReactiveFormsModule, FormsModule } from '@angular/forms';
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
import { CommonModule } from '@angular/common';
// Import SharedModule instead of individual components
import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-executive-stock-report',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    SharedModule // This exports CardComponent and DataTableComponent
  ],
  templateUrl: './executive-stock-report.component.html',
  styleUrl: './executive-stock-report.component.scss'
})
export class ExecutiveStockReportComponent implements OnInit, OnDestroy {
  imageUrl: any = "../../assets/images/haima_header.png";

  private destroy$ = new Subject<void>();

  rowBtnConfig = [];

  tableHeaders = [
    // { key: 's_no', display: 'SNO' },
    { key: 'item_group_name', display: 'ITEM GROUP NAME' },
    { key: 'sub_group_3_name', display: 'SUB GROUP 3' },
    // { key: 'brand_name', display: 'BRAND' },
    // { key: 'supplier_name', display: 'SUPPLIER NAME' },
    { key: 'item_no', display: 'ITEM NO' },
    { key: 'item_name', display: 'ITEM NAME' },
    { key: 'warehouse_name', display: 'WAREHOUSE' },
    { key: 'instock', display: 'INSTOCK', format: 'indianCurrency', decimalPlaces: 0 },
    { key: 'committed', display: 'COMMITTED', format: 'indianCurrency', decimalPlaces: 0 },
    { key: 'avail_stock', display: 'AVAIL STOCK', format: 'indianCurrency', decimalPlaces: 0 },
    { key: 'sailing_qty', display: 'SAILING QTY', format: 'indianCurrency', decimalPlaces: 0 },
    // { key: 'ordered', display: 'ORDERED', format: 'numberFormat' },
    // { key: 'total_stock', display: 'TOTAL STOCK', format: 'numberFormat' },
    // { key: 'last_months_moving', display: 'LAST MONTHS MOVING', format: 'numberFormat' }
  ];

  options = { excel: true, title: 'Supplier Moving Report', is_grandTotal: true };
  dataList: any = [];
  public userPermissions: any = {};
  enableFlg: number = 0;
  isLoading: boolean = false;
  filterForm: FormGroup;
  current_date = new Date();
  dateError: string = '';
  fromDate: any;
  toDate: any;

  // Dropdown lists
  item_groups_list: any = [];
  brand_list: any = [];
  sub_group_3_list: any = [];
  supplier_list: any = [];

  // Selected values
  selectedSupplier: any = null;
  selectedItem: any = null;

  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @Input() state: any;
  companyPDF: any;
  warehouse_list: any = [];

  showHelp = false;

  reportNotes: string[] = [
    'This report shows the current stock position of each active item: how much is in stock, how much is already promised to customers, and how much is free to sell.',
    'Instock, Committed and Avail Stock are always as of today. Changing the From Date and To Date does not change these figures.',
    'Item Group, Sub Group 3, Item No and Warehouse filters narrow the list. Each row shows one item in one warehouse. When Warehouse is "All", an item with stock in several warehouses appears once for each of them, and the grand total at the bottom adds up all those rows.',
    'Avail Stock = Instock - Committed. A negative Avail Stock means more quantity has been promised to customers than is currently in stock.',
    'An item is listed under a warehouse only if that warehouse has stock or committed quantity for it. If Instock and Committed are both 0 for an item in a warehouse, that row is not shown, even if it has a Sailing Qty. If an item has no Item Group set in the item master, it shows "All". If it has no Sub Group 3, that column is blank.',
    'Sailing Qty is for information only. It is not added to or subtracted from Instock, Committed or Avail Stock.'
  ];

  columnGuide = [
    {
      column: 'Item Group Name',
      source: 'Item master',
      explanation: 'The group or category the item belongs to.'
    },
    {
      column: 'Sub Group 3',
      source: 'Item master',
      explanation: 'The Sub Group 3 the item belongs to. Blank if none is set.'
    },
    // {
    //   column: 'Brand',
    //   source: 'Item master',
    //   explanation: 'The brand (manufacturer) of the item.'
    // },
    {
      column: 'Item No',
      source: 'Item master',
      explanation: 'The unique code of the item.'
    },
    {
      column: 'Item Name',
      source: 'Item master',
      explanation: 'The name of the item.'
    },
    {
      column: 'Warehouse',
      source: 'Warehouse master',
      explanation: 'The warehouse the Instock, Committed and Avail Stock figures on that row belong to.'
    },
    {
      column: 'Instock',
      source: 'Stock records',
      explanation: 'Quantity physically available in the warehouse shown on that row. It is the total quantity received minus the total quantity issued for the item in that warehouse, from the beginning up to today.'
    },
    {
      column: 'Committed',
      source: 'Open sales orders',
      explanation: 'Quantity already promised to customers but not yet delivered from the warehouse shown on that row. It is the remaining quantity on sales orders that are not closed or cancelled.'
    },
    {
      column: 'Avail Stock',
      source: 'Calculated',
      explanation: 'Quantity free to sell. Calculated as Instock - Committed.'
    },
    {
      column: 'Sailing Qty',
      source: 'Open purchase orders',
      explanation: 'Quantity marked as sailing (on the way) on purchase orders that are not closed or cancelled, for the warehouse shown on that row. It is shown for information only and is not used in Instock, Committed or Avail Stock.'
    }
  ];

  constructor(
    private apiService: ApiService,
    private fb: FormBuilder,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService,
    private tabService: TabService,
    private mService: NgbModal
  ) {
    let companyPDF = this.tabService.getCompanyPDFheaderfooter();
    if (companyPDF) {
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
      sub_group_3_id: [''],
      brand_id: [''],
      supplier_id: [''],
      supplier_name: [''],
      item_id: [''],
      item_no: [''],
      warehouse_id: ['All']
    });
  }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title || 'Supplier Moving Report';
    this.getDropdownData();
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
          this.sub_group_3_list = dataList?.sub_group_3_list || [];
          this.getSupplierList();
          this.isLoading = false;
          this.loadingService.hide();
        },
        error => {
          this.isLoading = false;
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
          this.warehouse_list = dataList?.warehouse_list || [];
        },
        error => {
          console.error('Error fetching supplier list:', error);
        }
      );
  }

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

  openItemModal(): void {
    const modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };

    const modalRef = this.mService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.item_listed = 0;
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

    this.apiService.post('reports/executive-stock-report', filters)
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (data: any) => {
          this.enableFlg = 1;
          this.dataList = data.data || [];
          this.isLoading = false;
          this.loadingService.hide();
        },
        error => {
          console.error('Error applying filters:', error);
          this.isLoading = false;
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
      // item_group_id: [''],
      item_group_id: '',
      sub_group_3_id: '',
      brand_id: [''],
      supplier_id: [''],
      supplier_name: [''],
      item_id: [''],
      item_no: [''],
      warehouse_id: 'All'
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
        if (header.format === 'indianCurrency') {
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
      // item.supplier_name || '',
      item.item_no || '',
      item.item_name || '',
      item.warehouse_name || '',
      this.formatNumber(item.instock),
      this.formatNumber(item.committed),
      this.formatNumber(item.avail_stock),
      // this.formatNumber(item.ordered),
      this.formatNumber(item.total_stock),
      this.formatNumber(item.last_months_moving)
    ]);

    const totals = [
      'Total',
      '',
      '',
      // '',
      '',
      '',
      '',
      this.formatNumber(this.getTotal('instock')),
      this.formatNumber(this.getTotal('committed')),
      this.formatNumber(this.getTotal('avail_stock')),
      // this.formatNumber(this.getTotal('ordered')),
      this.formatNumber(this.getTotal('total_stock')),
      this.formatNumber(this.getTotal('last_months_moving'))
    ];

    (doc as any).autoTable({
      head: [['SNO', 'ITEM GROUP NAME', 'BRAND', 'ITEM NO', 'ITEM NAME', 'WAREHOUSE', 'INSTOCK', 'COMMITTED', 'AVAIL STOCK', 'TOTAL STOCK', 'LAST MONTHS MOVING']],
      body: tableData,
      foot: [totals],
      startY: startY,
      styles: { fontSize: 5, overflow: 'linebreak' },
      columnStyles: {
        0: { cellWidth: 15 },
        1: { cellWidth: 30 },
        2: { cellWidth: 25 },
        // 3: { cellWidth: 30 },
        4: { cellWidth: 20 },
        5: { cellWidth: 35 },
        6: { cellWidth: 25, halign: 'right' },
        7: { cellWidth: 25, halign: 'right' },
        8: { cellWidth: 25, halign: 'right' },
        9: { cellWidth: 25, halign: 'right' },
        10: { cellWidth: 25, halign: 'right' },
        11: { cellWidth: 35, halign: 'right' }
      },
      theme: 'grid',
      footStyles: {
        fillColor: [220, 220, 220],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
      },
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
  clearItemSelection(): void {
    this.selectedItem = null;
    this.filterForm.patchValue({
      item_id: '',
      item_no: ''
    });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}