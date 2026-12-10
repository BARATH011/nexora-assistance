import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { ModalService } from 'src/app/_services/modal.service';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindwhseComponent } from 'src/app/masters/warehouses/findwhse/findwhse.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
interface TableHeader {
  key: string;
  display: string;
  format?: string;
  condition?: (item: any) => string;
}

interface StockMovement {
  item_code: string;
  item_name: string;
  warehouse: string;
  opening_balance_qty: number;
  received_qty: number;
  issued_qty: number;
  balance_qty: number;
  item_cost: number;
  running_cost: number;
  balance_stock_value: number;
  average_rate: number;
}

@Component({
  selector: 'app-stock-movement-report',
  standalone: true,
  imports: [CommonModule, FormsModule, SharedModule],
  templateUrl: './stock-movement-report.component.html',
  styleUrl: './stock-movement-report.component.scss'
})
export class StockMovementReportComponent implements OnInit {

  stockMovements: any = [];
  filters: any = {
    startDate: '',
    endDate: '',
    status: 'All',
    warehouse_id: null
  };

  model: any = {
    warehouse_id: null
  };

  isWarehouseLocked: boolean = false;
  allowedWarehouses: any[] = [];
  showWarehouseDropdown = false;
  warehouse: any = null;
  selectedWarehouses: any[] = [];


  showHelp = false;
  isLoading = false;

  reportNotes: string[] = [
    'This report shows one row for each item in each warehouse. It tells you how much stock you started with, how much came in, how much went out, and how much is left at the end of the selected period.',
    'Opening Balance Qty is the closing stock of the previous day. For example, if the Start Date is 1 October, the opening is the stock left at the end of 30 September (everything received minus everything issued before the Start Date).',
    'Received Quantity and Issued Quantity cover only the movements dated from the Start Date to the End Date (both dates included).',
    'Balance Quantity is the stock available at the end of the period: Opening Balance Qty + Received Quantity - Issued Quantity. Documents dated after the End Date are not counted.',
    'Example: Opening 50 + Received 100 - Issued 30 = Balance 120.',
    'Quantities are placed by the Document Date, so a document entered later with an earlier date is counted in the correct period.',
    'An item is listed only if it had stock at the start of the period or any movement during it. If you are assigned to specific warehouses, only those warehouses are shown.'
  ];

  columnGuide = [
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
      explanation: 'The warehouse in which the stock is held. The same item appears once for each warehouse.'
    },
    {
      column: 'Opening Balance Qty',
      source: 'Stock records',
      explanation: 'Closing stock of the previous day, that is, the stock at the start of the period. Total quantity received minus total quantity issued, for all documents dated before the Start Date.'
    },
    {
      column: 'Received Quantity',
      source: 'Stock records',
      explanation: 'Total quantity that came in from the Start Date to the End Date, from all stock documents (purchase receipts, material receipts, opening balances, transfers in, sales credit memos, etc.).'
    },
    {
      column: 'Issued Quantity',
      source: 'Stock records',
      explanation: 'Total quantity that went out from the Start Date to the End Date, from all stock documents (material issues, sales deliveries, sales invoices, transfers out, purchase credit memos, spare deliveries, etc.).'
    },
    {
      column: 'Balance Quantity',
      source: 'Calculated',
      explanation: 'Stock at the end of the period. Calculated as Opening Balance Qty + Received Quantity - Issued Quantity.'
    }
  ];

  @Input() state: any;
  @Input() title: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('menuId') menuId!: number;
  rowBtnConfig = [];

  tableHeaders: TableHeader[] = [
    // { key: 'item_code', display: 'Item Code' },
    { key: 'item_no', display: 'Item No' },
    { key: 'item_name', display: 'Item Name' },
    { key: 'warehouse', display: 'Warehouse' },
    { key: 'opening_balance_qty', display: 'Opening Balance Qty', format: 'numberFormat' },
    { key: 'received_qty', display: 'Received Quantity', format: 'numberFormat' },
    { key: 'issued_qty', display: 'Issued Quantity', format: 'numberFormat' },
    { key: 'balance_qty', display: 'Balance Quantity', format: 'numberFormat' },
    // { key: 'item_cost', display: 'Item Cost', format: 'numberFormat' },
    // { key: 'running_cost', display: 'Running Cost', format: 'numberFormat' },
    // { key: 'balance_stock_value', display: 'Balance Stock Value', format: 'numberFormat' },
    //{ key: 'average_rate', display: 'Average Rate', format: 'numberFormat' }
  ];

  options = { excel: true, title: 'Stock Movement Report', is_grandTotal: true };

  dataList: any = [];
  startDate!: string;
  endDate!: string;
  imageUrl: string = 'assets/images/haima_header.png';

  constructor(
    private mService: NgbModal,
    private apiService: ApiService,
    private loadingService: LoadingService,
    private modalService: ModalService,
    private iconButtonService: IconButtonService,
  ) { }

  ngOnInit(): void {
    this.setDefaultDates();
    this.setDefaultWarehouseFromLoggedInUser();
  }

  setDefaultDates(): void {
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filters.startDate = startDate;
    this.filters.endDate = endDate;
  }

  setDefaultWarehouseFromLoggedInUser(): void {
    const userStr = localStorage.getItem('currentUser');
    const empDetailsStr = localStorage.getItem('empDetails');
    let employeeId: any = null;

    if (empDetailsStr) {
      try {
        const empDetails = JSON.parse(empDetailsStr);
        employeeId = empDetails?.id;
      } catch (e) { }
    }

    if (!employeeId && userStr) {
      try {
        const loggedInUser = JSON.parse(userStr);
        employeeId = loggedInUser?.empDetails?.id || loggedInUser?.data?.user?.emp_id;
      } catch (e) { }
    }

    if (!employeeId) {
      this.applyFilters();
      return;
    }

    // Fetch the employee's LATEST record (fresh warehouse_id, may be "3,5")
    this.apiService.get('employees/' + employeeId).subscribe({
      next: (res: any) => {
        const employee = res?.data || res;
        const warehouseIdCsv = employee?.warehouse_id || '';

        if (!warehouseIdCsv) {
          this.applyFilters();
          return;
        }

        this.model.warehouse_id = warehouseIdCsv;
        this.filters.warehouse_id = warehouseIdCsv;

        // Now resolve the ids into names using the warehouse dropdown list
        this.apiService.get('employees/getDropdownData').subscribe({
          next: (dropdownRes: any) => {
            const warehouseList = dropdownRes?.data?.warehouse_list || [];
            const ids = warehouseIdCsv.split(',').map((v: string) => v.trim()).filter(Boolean);

            this.allowedWarehouses = warehouseList.filter((w: any) => ids.includes(String(w.id)));
            this.selectedWarehouses = [...this.allowedWarehouses];
            this.isWarehouseLocked = true;
            this.applyFilters();
          },
          error: () => {
            this.applyFilters();
          }
        });
      },
      error: () => {
        this.applyFilters();
      }
    });
  }

  getWarehouseDisplayNames(): string {
    if (this.selectedWarehouses && this.selectedWarehouses.length > 0) {
      return this.selectedWarehouses.map((w: any) => w.warehouse_name || w.name).join(', ');
    }
    if (this.warehouse) {
      return this.warehouse.warehouse_name || this.warehouse.name || this.warehouse.warehouse_code || '';
    }
    return '';
  }

  isWarehouseSelected(w: any): boolean {
    return this.selectedWarehouses.some(s => s.id === w.id);
  }

  toggleWarehouse(w: any): void {
    if (this.isWarehouseSelected(w)) {
      if (this.selectedWarehouses.length === 1) return; // keep at least one
      this.selectedWarehouses = this.selectedWarehouses.filter(s => s.id !== w.id);
    } else {
      this.selectedWarehouses = [...this.selectedWarehouses, w];
    }
    this.syncWarehouseFilter();
  }

  selectAllAllowedWarehouses(): void {
    this.selectedWarehouses = [...this.allowedWarehouses];
    this.syncWarehouseFilter();
  }

  // updates the filter only; the report loads when "Apply Filters" is clicked
  syncWarehouseFilter(): void {
    const ids = this.selectedWarehouses.map(w => w.id).join(',');
    this.model.warehouse_id = ids;
    this.filters.warehouse_id = ids;
  }

  formatDateForInput(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  applyFilters(): void {
    this.showWarehouseDropdown = false;
    this.isLoading = true;
    this.loadingService.show();

    this.apiService.post('reports/getStockMovementReports', this.filters)
      .subscribe(
        data => {
          this.dataList = data?.data || [];
        },
        error => {
          console.error('Error fetching stock movement data:', error);
        },
        () => {
          this.isLoading = false;
          this.loadingService.hide();
        }
      );
  }

  calculateTotals(): void {

  }

  exportToExcel(): void {
    const reportName = 'Stock Movement Reports'; // Dynamically set the report name
    this.iconButtonService.exportToExcel(this.dataList, reportName, this.tableHeaders, 'date', this.filters.startDate, this.filters.endDate);
  }

  private formatHeaderName(header: string): string {
    return header
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  private saveAsExcelFile(buffer: any, fileName: string): void {
    const data: Blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(data);
    link.download = fileName;
    link.click();
  }

  async exportToPDF(): Promise<void> {
    const filteredData = this.dataList;
    const filename = 'StockMovementReport_' + this.filters.startDate + '_' + this.filters.endDate + '.pdf';
    const title = `Stock Movement Report (${this.formatDate(this.filters.startDate)} - ${this.formatDate(this.filters.endDate)})`;

    const doc = new jsPDF('p', 'mm', 'a4');

    // Add header image
    const headerImage = await this.fetchBase64(this.imageUrl);
    const pageWidth = doc.internal.pageSize.getWidth();
    const imageHeight = 40;
    doc.addImage(headerImage, 'PNG', 0, 0, pageWidth, imageHeight);

    let startY = imageHeight + 10;

    // Title
    doc.setFontSize(14);
    doc.text(title, 10, startY);
    startY += 5;

    // Warehouse filter info if selected
    if (this.warehouse) {
      doc.setFontSize(10);
      doc.text(`Warehouse: ${this.warehouse.name}`, 10, startY);
      startY += 5;
    }

    const tableColumns = this.tableHeaders.map(header => header.display);
    const tableRows = filteredData.map((row: any) =>
      this.tableHeaders.map(header => {
        // Use condition if it exists
        if (header.condition) {
          return header.condition(row);
        }
        if (header.format === 'dateFormat') return this.formatDate(row[header.key]);
        if (header.format === 'numberFormat') return Number(row[header.key]).toFixed(3);
        return row[header.key];
      })
    );

    const columnStyles: any = {};
    for (let i = 0; i < tableColumns.length; i++) {
      columnStyles[i] = { cellWidth: 'wrap' };
    }

    // Calculate grand totals
    const totals: any[] = [];
    this.tableHeaders.forEach((header, index) => {
      if (['opening_balance_qty', 'received_qty', 'issued_qty', 'balance_qty',
        'item_cost', 'running_cost', 'balance_stock_value', 'average_rate'].includes(header.key)) {
        const sum = this.dataList.reduce((acc: number, item: any) => acc + (Number(item[header.key]) || 0), 0);
        totals[index] = sum.toFixed(2);
      } else if (index === 0) {
        totals[index] = 'Grand Total';
      } else {
        totals[index] = '';
      }
    });

    (doc as any).autoTable({
      head: [tableColumns],
      body: tableRows,
      foot: [totals],
      showFoot: 'lastPage',
      startY: startY,
      styles: { fontSize: 6, overflow: 'linebreak' },
      columnStyles: columnStyles,
      theme: 'grid',
      footStyles: {
        fillColor: [220, 220, 220],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
      },
    });

    doc.save(filename);
  }

  // Rest of your methods remain the same...
  formatNumber(value: any): string {
    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(3);
    }
    return '';
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
    };
    return date.toLocaleDateString('en-US', options);
  }

  printPreview(): void {
    const section = document.getElementById('stockMovementTable');
    const imageUrl = this.imageUrl;

    if (section) {
      section.classList.remove('hide');

      const printWindow = window.open('', '', 'height=600,width=800');
      const printContents = section.outerHTML;

      const clonedSection = section.cloneNode(true) as HTMLElement;
      const image = new Image();
      image.src = imageUrl;
      image.alt = 'Header Image';
      image.className = 'header-image';

      image.onload = () => {
        printWindow?.document.write('<html><head><title>Print Preview</title>');
        printWindow?.document.write(`<style>
            body { font-family: Arial, sans-serif; }
            .report-table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 20px;
              border: 1px solid #000 !important;
            }
            .report-table th,
            .report-table td {
              text-align: center;
              padding: 8px;
              border: 1px solid #000 !important;
              font-size: 10px;
            }
            .header-image {
              display: block;
              margin: 0 auto;
              width: 100%;
              max-width: 200px;
              height: auto;
            }
            .report-title {
              text-align: center;
              font-size: 16px;
              font-weight: bold;
              margin: 10px 0;
            }
          </style>`);

        printWindow?.document.write('</head><body>');
        printWindow?.document.write(`<div class="report-title">Stock Movement Report</div>`);
        printWindow?.document.write(clonedSection.outerHTML);
        printWindow?.document.write('</body></html>');

        printWindow?.document.close();
        printWindow?.focus();
        printWindow?.print();

        section.classList.add('hide');
      };

      image.onerror = () => {
        console.error('Image failed to load.');
      };
    }
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;

    if (type == 'warehouse') {
      modalRef = this.mService.open(FindwhseComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {


        let warehouse_id = item.id;
        this.model.warehouse_id = item.id;
        this.filters.warehouse_id = item.id;
        this.warehouse = item;
        console.log("item", warehouse_id);

        // this.applyFilters();

        modalRef.close();
      });
    }


  }

  changeWarehouse(warehouseName: string): void {

    if (!warehouseName || warehouseName.trim() === '') {
      this.model.warehouse_id = '';
      this.warehouse = null;
      this.applyFilters();
    }
  }

  clearWarehouse(): void {
    this.model.warehouse_id = null;
    this.filters.warehouse_id = null;
    this.warehouse = null;
    this.selectedWarehouses = [];
    this.applyFilters();
  }

  onFilterChanged(filters: any): void {
    this.filters = { ...this.filters, ...filters };
    this.applyFilters();
  }

  async fetchBase64(url: string): Promise<string> {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  print(): void {
    const printContents = document.getElementById('stockMovementTable')?.outerHTML;
    if (printContents) {
      const originalContents = document.body.innerHTML;
      document.body.innerHTML = printContents;
      window.print();
      document.body.innerHTML = originalContents;
      window.location.reload();
    }
  }
}
