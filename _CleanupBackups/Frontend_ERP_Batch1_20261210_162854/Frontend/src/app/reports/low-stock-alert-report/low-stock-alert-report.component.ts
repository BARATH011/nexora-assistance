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
import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-low-stock-alert-report',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    SharedModule
  ],
  templateUrl: './low-stock-alert-report.component.html',
  styleUrl: './low-stock-alert-report.component.scss'
})
export class LowStockAlertReportComponent implements OnInit, OnDestroy {
  imageUrl: any = "../../assets/images/haima_header.png";

  private destroy$ = new Subject<void>();

  rowBtnConfig = [];

  tableHeaders = [
    { key: 'item_no', display: 'ITEM NO' },
    { key: 'item_group_name', display: 'ITEM GROUP' },
    { key: 'supplier_model', display: 'SUPPLIER MODEL' },
    { key: 'brand_manufacturer', display: 'BRAND & MANUFACTURER' },
    { key: 'preferred_vendor_name', display: 'PREFERRED VENDOR' },
    { key: 'instock', display: 'IN STOCK', format: 'indianCurrency', decimalPlaces: 0 },
    { key: 'committed', display: 'COMMITTED', format: 'indianCurrency', decimalPlaces: 0 },
    { key: 'avail_stock', display: 'AVAILABLE', format: 'indianCurrency', decimalPlaces: 0 }
  ];

  options = { excel: true, title: 'Low Stock Alert Report', is_grandTotal: false };
  dataList: any = [];
  public userPermissions: any = {};
  enableFlg: number = 0;
  filterForm: FormGroup;
  current_date = new Date();
  // dateError: string = '';
  // fromDate: any;
  // toDate: any;

  item_groups_list: any = [];
  brand_list: any = [];
  supplier_list: any = [];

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

    this.filterForm = this.fb.group({
      item_group_id: [''],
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
    this.title = this.userPermissions.title || 'Low Stock Alert Report';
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
          this.warehouse_list = dataList?.warehouse_list || [];
        },
        error => {
          console.error('Error fetching supplier list:', error);
        }
      );
  }

  openSupplierModal(): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.partner_type = "supplier_vendor";
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      if (item && item.id) {
        this.selectedSupplier = item;
        this.filterForm.patchValue({ supplier_id: item.id, supplier_name: item.name });
      }
      modalRef.close();
    });
  }

  openItemModal(): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.mService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.item_listed = 0;
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      if (item && item.id) {
        this.selectedItem = item;
        this.filterForm.patchValue({ item_id: item.id, item_no: item.item_no });
      }
      modalRef.close();
    });
  }

  onItemGroupChange(event: any) {
    console.log('Item Group changed:', event);
  }

  // validateDates() {
  //   const fromDate = new Date(this.filterForm.value.fromDate);
  //   const toDate = new Date(this.filterForm.value.toDate);
  //   this.dateError = '';
  //   if (toDate < fromDate) {
  //     this.dateError = 'To Date must be greater than or equal to the From date.';
  //     return false;
  //   }
  //   return true;
  // }

  applyFilters(filterForm: FormGroup): void {
    const filters = filterForm.value;
    this.loadingService.show();

    this.apiService.post('reports/low-stock-alert-report', filters)
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (data: any) => {
          this.enableFlg = 1;
          this.dataList = data.data || [];
          this.loadingService.hide();
        },
        error => {
          console.error('Error applying filters:', error);
          this.loadingService.hide();
        }
      );
  }

  resetFilters(): void {
    this.filterForm.patchValue({
      item_group_id: [''],
      brand_id: [''],
      supplier_id: [''],
      supplier_name: [''],
      item_id: [''],
      item_no: [''],
      warehouse_id: 'All'
    });
    // this.dateError = '';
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

    const excelData = this.dataList.map((item: any) => {
      const row: any = {};
      this.tableHeaders.forEach(header => {
        let value = item[header.key];
        value = header.format === 'indianCurrency' ? this.formatNumber(value) : (value ?? '');
        row[header.display] = value;
      });
      return row;
    });

    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(excelData);
    worksheet['!cols'] = this.tableHeaders.map(() => ({ wch: 20 }));

    const workbook: XLSX.WorkBook = {
      Sheets: { 'Low Stock Alert Report': worksheet },
      SheetNames: ['Low Stock Alert Report']
    };

    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    this.saveAsExcelFile(excelBuffer, 'LowStockAlertReport');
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
          .report-table { width: 100%; border-collapse: collapse; margin-top: 20px; border: 1px solid #000!important; }
          .report-table th, .report-table td { text-align: center; padding: 8px; border: 1px solid #000!important; }
          .report-table td.text-right { text-align: right; }
          .header-image { display: block; margin: 0 auto; width: 100%; max-width: 200px; height: auto; }
          .header { text-align: center; margin-bottom: 20px; }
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
    const imageHeight = 40;

    doc.addImage(headerImage, 'PNG', 0, 0, pageWidth, imageHeight);

    let startY = imageHeight + 10;
    doc.setFontSize(14);
    const title = `Low Stock Alert Report`;
    doc.text(title, 10, startY);
    startY = startY + 5;

    const tableData = this.dataList.map((item: any) => [
      item.item_no || '',
      item.item_group_name || '',
      item.supplier_model || '',
      item.brand_manufacturer || '',
      item.preferred_vendor_name || '',
      this.formatNumber(item.instock),
      this.formatNumber(item.committed),
      this.formatNumber(item.avail_stock)
    ]);

    const totals = [
      'Total', '', '', '', '',
      this.formatNumber(this.getTotal('instock')),
      this.formatNumber(this.getTotal('committed')),
      this.formatNumber(this.getTotal('avail_stock'))
    ];

    (doc as any).autoTable({
      head: [['ITEM NO', 'ITEM GROUP', 'SUPPLIER MODEL', 'BRAND & MANUFACTURER', 'PREFERRED VENDOR', 'IN STOCK', 'COMMITTED', 'AVAILABLE']],
      body: tableData,
      foot: [totals],
      startY: startY,
      styles: { fontSize: 6, overflow: 'linebreak' },
      columnStyles: {
        0: { cellWidth: 25 },
        1: { cellWidth: 30 },
        2: { cellWidth: 30 },
        3: { cellWidth: 45 },
        4: { cellWidth: 35 },
        5: { cellWidth: 25, halign: 'right' },
        6: { cellWidth: 25, halign: 'right' },
        7: { cellWidth: 25, halign: 'right' }
      },
      theme: 'grid',
      footStyles: { fillColor: [220, 220, 220], textColor: [0, 0, 0], fontStyle: 'bold' }
    });

    doc.save(`LowStockAlertReport_${new Date().getTime()}.pdf`);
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
    this.filterForm.patchValue({ item_id: '', item_no: '' });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}