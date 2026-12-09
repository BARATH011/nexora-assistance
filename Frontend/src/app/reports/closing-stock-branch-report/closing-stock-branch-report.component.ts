import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { FindwhseComponent } from 'src/app/masters/warehouses/findwhse/findwhse.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { ModalService } from 'src/app/_services/modal.service';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-closing-stock-branch-report',
  standalone: true,
  imports: [CommonModule, FormsModule, SharedModule],
  templateUrl: './closing-stock-branch-report.component.html',
  styleUrl: './closing-stock-branch-report.component.scss'
})
export class ClosingStockBranchReportComponent implements OnInit {

  imageUrl: any = "../../assets/images/haima_header.png";
  item_list: any = [];
  isLoading: boolean = false;
  model: any = {
    startDate: '',
    endDate: '',
    warehouse_id: null,
    item_id: '',
    item_no: '',
    item_group_id: 'All'
  };

  isWarehouseLocked: boolean = false;
  allowedWarehouses: any[] = [];
  assignedWarehouseIds: string = '';
  showWarehouseDropdown = false;
  warehouse: any = null;
  selectedWarehouses: any[] = [];
  dropdown_warehouse_list: any[] = [];

  rowBtnConfig = [];

  tableHeaders: any = [
    // { key: 'item_no', display: 'Item Code', format: 'view', onclick: (item: any) => this.viewDocument(item) },
    { key: 'item_no', display: 'Item Code' },
    { key: 'item_name', display: 'Item Description' },
    { key: 'stock_available', display: 'Stock Qty', format: 'numberFormat', decimalPlaces: 0, align: 'center' },
    // { key: 'item_cost', display: 'Unit Price', format: 'numberFormat' },
    // { key: 'total_cost', display: 'Stock Value', format: 'numberFormat' },
    { key: 'warehouse_name', display: 'Warehouse' },
    { key: 'item_group_name', display: 'Item Group' },
  ];

  options: any = { excel: true, title: 'Closing Stock Branch Report', is_grandTotal: true };
  dataList: any = [];
  public userPermissions: any = {};

  enableFlg: number = 0;
  items: any;
  current_date = new Date();
  selectedYear: number;
  monthyear: any = '';
  dateError: string = '';
  groupedLPOData: any[] = [];

  item_groups_list: any = [];
  warehouse_list: any = [];
  item_details: any;

  showHelp = false;

  reportNotes: string[] = [
    'This report shows the closing stock of each item in each warehouse: the stock left after the last movement within the selected dates.',
    'Example: if an item\'s last movement in the selected dates left 90 in the warehouse, the report shows 90. If you shorten the To Date to before that movement, it shows the stock left after the previous movement.',
    'An item is listed if it has any stock record on or before the To Date. The From Date is not used.',
    'The Warehouse list shows only the warehouse(s) assigned to you. By default all of them are included, and you can untick any to see fewer. If no warehouse is assigned to you, you can choose one, or leave it blank to see all warehouses.',
    'Item and Item Group narrow the list. The same item appears once for each warehouse that holds it.',
    'Stock Qty is the stock figure recorded in the system when the last entry was posted.'
  ];

  columnGuide = [
    {
      column: 'Item Code',
      source: 'Item master',
      explanation: 'The unique code of the item.'
    },
    {
      column: 'Item Description',
      source: 'Item master',
      explanation: 'The name of the item.'
    },
    {
      column: 'Stock Qty',
      source: 'Stock records',
      explanation: 'The stock left in the warehouse after the last movement of the item within the selected dates, as recorded when that entry was posted.'
    },
    {
      column: 'Warehouse',
      source: 'Warehouse master',
      explanation: 'The warehouse holding the stock. The same item appears once for each warehouse.'
    },
    {
      column: 'Item Group',
      source: 'Item master',
      explanation: 'The group or category of the item.'
    }
  ];

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  constructor(
    private apiService: ApiService,
    private mService: NgbModal,
    private userAccessService: UserAccessService,
    private modalService: ModalService,
    private loadingService: LoadingService,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
  ) {
    let companyPDF = this.tabService.getCompanyPDFheaderfooter();
    if (companyPDF) {
      this.imageUrl = companyPDF.pdf_header;
    }
  }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = (this.userPermissions && this.userPermissions.title) ? (this.userPermissions.title + '') : (this.title || 'Closing Stock Branch Report');
    if (this.options) {
      this.options.title = this.title;
    }
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.current_date.toISOString().slice(0, 10);

    this.tableHeaders = [
      // { key: 'item_no', display: 'Item Code', format: 'view', onclick: (item: any) => this.viewDocument(item) },
      { key: 'item_no', display: 'Item Code' },
      { key: 'item_name', display: 'Item Description' },
      { key: 'stock_available', display: 'Stock Qty', format: 'numberFormat', decimalPlaces: 0, align: 'center' },   // removed: format: 'numberFormat'
      // { key: 'item_cost', display: 'Unit Price', format: 'numberFormat' },
      // { key: 'total_cost', display: 'Stock Value', format: 'numberFormat' },
      { key: 'warehouse_name', display: 'Warehouse' },
      { key: 'item_group_name', display: 'Item Group' },
    ];
    this.model.startDate = startDate;
    this.model.endDate = endDate;

    // Immediately lock warehouse if already assigned to employee in localStorage
    this.initWarehouseFromLocalStorage();

    // Load dropdown data to resolve warehouse display names
    this.getDropdownData();

    // Refresh employee record from backend (handles any recent updates to employee warehouse assignments)
    this.setDefaultWarehouseFromLoggedInUser();
  }

  initWarehouseFromLocalStorage(): void {
    const empDetailsStr = localStorage.getItem('empDetails');
    const userStr = localStorage.getItem('currentUser');
    let warehouseIdCsv: string = '';

    if (empDetailsStr) {
      try {
        const emp = JSON.parse(empDetailsStr);
        if (emp?.warehouse_id) {
          warehouseIdCsv = String(emp.warehouse_id).trim();
        }
      } catch (e) { }
    }

    if (!warehouseIdCsv && userStr) {
      try {
        const u = JSON.parse(userStr);
        if (u?.empDetails?.warehouse_id) {
          warehouseIdCsv = String(u.empDetails.warehouse_id).trim();
        }
      } catch (e) { }
    }

    if (warehouseIdCsv && warehouseIdCsv !== 'All') {
      this.model.warehouse_id = warehouseIdCsv;
      this.assignedWarehouseIds = warehouseIdCsv;
      this.isWarehouseLocked = true;
    }
  }

  resolveWarehouseNames(): void {
    if (!this.model.warehouse_id || this.model.warehouse_id === 'All') {
      return;
    }

    const combined = [
      ...(Array.isArray(this.warehouse_list) ? this.warehouse_list : []),
      ...(Array.isArray(this.dropdown_warehouse_list) ? this.dropdown_warehouse_list : [])
    ];

    if (combined.length > 0) {
      const toIds = (v: any) => String(v).split(',').map((x: string) => x.trim()).filter(Boolean);
      const currentIds = toIds(this.model.warehouse_id);
      // restricted employee: always resolve from the assigned list, not from the narrowed selection
      const assignedIds = (this.isWarehouseLocked && this.assignedWarehouseIds)
        ? toIds(this.assignedWarehouseIds)
        : currentIds;

      const uniqueMap = new Map<string, any>();
      for (const w of combined) {
        if (w && w.id !== undefined && w.id !== null && assignedIds.includes(String(w.id))) {
          if (!uniqueMap.has(String(w.id))) {
            uniqueMap.set(String(w.id), w);
          }
        }
      }

      if (uniqueMap.size > 0) {
        const all = Array.from(uniqueMap.values());
        if (this.isWarehouseLocked) {
          this.allowedWarehouses = all;
        }
        this.selectedWarehouses = all.filter((w: any) => currentIds.includes(String(w.id)));
      }
    }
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

    // Fetch the employee's fresh record from backend
    this.apiService.get('employees/' + employeeId).subscribe({
      next: (res: any) => {
        const employee = res?.data || res;
        const warehouseIdCsv = employee?.warehouse_id || '';

        if (warehouseIdCsv && warehouseIdCsv !== 'All') {
          this.model.warehouse_id = String(warehouseIdCsv).trim();
          this.assignedWarehouseIds = String(warehouseIdCsv).trim();
          this.isWarehouseLocked = true;

          // Resolve names using employees/getDropdownData like stock movement report
          this.apiService.get('employees/getDropdownData').subscribe({
            next: (dropdownRes: any) => {
              this.dropdown_warehouse_list = dropdownRes?.data?.warehouse_list || [];
              this.resolveWarehouseNames();
              this.applyFilters();
            },
            error: () => {
              this.resolveWarehouseNames();
              this.applyFilters();
            }
          });
          return;
        } else {
          this.isWarehouseLocked = false;
        }

        this.applyFilters();
      },
      error: () => {
        // If network / endpoint fails, keep localStorage assignment and apply filters
        this.resolveWarehouseNames();
        this.applyFilters();
      }
    });
  }

  getWarehouseDisplayNames(): string {
    if (this.selectedWarehouses && this.selectedWarehouses.length > 0) {
      return this.selectedWarehouses
        .map((w: any) => w.warehouse_name || w.name || w.warehouse_code || w.code || '')
        .filter(Boolean)
        .join(', ');
    }
    if (this.warehouse) {
      return this.warehouse.warehouse_name || this.warehouse.name || this.warehouse.warehouse_code || this.warehouse.code || '';
    }
    return '';
  }

  isWarehouseSelected(w: any): boolean {
    return this.selectedWarehouses.some((s: any) => s.id === w.id);
  }

  toggleWarehouse(w: any): void {
    if (this.isWarehouseSelected(w)) {
      if (this.selectedWarehouses.length === 1) return; // keep at least one
      this.selectedWarehouses = this.selectedWarehouses.filter((s: any) => s.id !== w.id);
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
    this.model.warehouse_id = this.selectedWarehouses.map((w: any) => w.id).join(',');
  }

  clearWarehouse(): void {
    if (this.isWarehouseLocked) {
      return;
    }
    this.model.warehouse_id = 'All';
    this.warehouse = null;
    this.selectedWarehouses = [];
    this.applyFilters();
  }

  changeItems(item_no: any) {
    if (item_no == '') {
      this.model.item_no = '';
      this.model.item_id = '';
    }
  }

  getDropdownData() {
    this.loadingService.show();
    this.apiService.get('common/getDropdownData')
      .subscribe({
        next: (data: any) => {
          var dataList = data.data;
          this.warehouse_list = dataList?.warehouse_list || [];
          this.item_groups_list = dataList?.item_groups_list || [];
          this.resolveWarehouseNames();
          this.loadingService.hide();
        },
        error: (error: any) => {
          console.error(error);
          this.loadingService.hide();
        }
      });

    // Also fetch employees dropdown to ensure complete warehouse list is available
    this.apiService.get('employees/getDropdownData').subscribe({
      next: (dropdownRes: any) => {
        this.dropdown_warehouse_list = dropdownRes?.data?.warehouse_list || [];
        this.resolveWarehouseNames();
      },
      error: () => { }
    });
  }

  validateDates() {
    const startDate = new Date(this.model.startDate);
    const endDate = new Date(this.model.endDate);
    this.dateError = '';

    if (endDate < startDate) {
      this.dateError = 'To Date must be greater than or equal to the From date.';
      return;
    }
  }

  exportToExcel(): void {
    const reportName = this.title || 'Closing Stock Branch Report';
    this.iconButtonService.exportToExcel(this.dataList, reportName, this.tableHeaders, 'date', this.model.startDate, this.model.endDate);
  }

  private saveAsExcelFile(buffer: any, fileName: string): void {
    const data: Blob = new Blob([buffer], { type: 'application/octet-stream' });
    FileSaver.saveAs(data, `${fileName}_${new Date().getTime()}.xlsx`);
  }

  print(): void {
    const printElement = document.getElementById('poTable');
    if (!printElement) return;
    const printContents = printElement.outerHTML;
    const originalContents = document.body.innerHTML;
    document.body.innerHTML = printContents;
    window.print();
    document.body.innerHTML = originalContents;
    window.location.reload();
  }

  printPreview(): void {
    const section = document.getElementById('printSection');
    const imageUrl = this.imageUrl;

    if (section) {
      section.classList.remove('hide');

      const printWindow = window.open('', '', 'height=600,width=800');
      const clonedSection = section.cloneNode(true) as HTMLElement;
      const image = new Image();
      image.src = imageUrl;
      image.alt = 'Header Image';
      image.className = 'header-image';
      image.onload = () => {
        printWindow.document.write('<html><head><title>Print Preview</title>');
        printWindow.document.write(`<style>body { font-family: Arial, sans-serif;  }
           .report-table {
                width: 100%;
                border-collapse: collapse;
                margin-top: 20px;
                border:1px solid #000!important;
              }

              .report-table th,
              .report-table td {
                text-align: center;
                padding: 8px;
                border:1px solid #000!important;
              }
                .header-image {
              display: block;
              margin: 0 auto;
              width: 100%;
              max-width: 200px;
              height: auto;
            }
              .report-table40 {
    width: 50%;
    border-collapse: collapse;
    margin-top: 20px;
    border:1px solid #000!important;

}
.report-table40 th,
.report-table40 td {
    text-align: center;
    padding: 8px;
    border:1px solid #000!important;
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

      image.onerror = () => {
        console.error('Image failed to load.');
      };
    }
  }

  applyFilters(): void {
    this.showWarehouseDropdown = false;
    this.enableFlg = 1;
    this.getSummary(this.model);
  }

  getSummary(filters: any) {
    this.loadingService.show();
    this.apiService.post('reports/closing-stock-branch-reports', filters)
      .subscribe({
        next: (data: any) => {
          this.enableFlg = 1;
          this.dataList = (data.data || []).map((r: any) => ({
            ...r,
            stock_available: Math.round(Number(r.stock_available) || 0)
          }));
          this.loadingService.hide();
        },
        error: (error: any) => {
          console.error(error);
          this.loadingService.hide();
        }
      });
  }

  async exportToPDF(): Promise<void> {
    let filteredData = this.dataList.map((item: any) => {
      const row: any = {};
      this.tableHeaders.forEach((header: any) => {
        const keys = header.key.split('.');
        row[header.display] = keys.reduce((acc: any, key: string) => acc && acc[key], item);
      });
      return row;
    });

    let stockQtyTotal = 0;
    let stockValueTotal = 0;

    this.dataList.forEach((item: any) => {
      stockQtyTotal += Number(item.stock_available) || 0;
      stockValueTotal += Number(item.total_cost) || 0;
    });

    filteredData = filteredData.map((row: any) => ({
      ...row,
      'Date': this.formatDate(row['Date']),
      'Job Completion Date': this.formatDate(row['Job Completion Date']),
      'Stock Qty': Math.round(Number(row['Stock Qty']) || 0),
      // 'Unit Price': this.formatNumber(row['Unit Price']),
      // 'Stock Value': this.formatNumber(row['Stock Value']),
    }));

    const filename = 'ClosingStockBranchReports_' + this.formatDate(this.model.startDate) + '.pdf';
    const reportTitle = (this.title || 'Closing Stock Branch Report') + ' (' + this.formatDate(this.model.startDate) + ' -  ' + this.formatDate(this.model.endDate) + ') - Reports';

    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const imageWidth = pageWidth;
    const imageHeight = 40;

    try {
      const headerImage = await this.fetchBase64(this.imageUrl);
      doc.addImage(headerImage, 'PNG', 0, 0, imageWidth, imageHeight);
    } catch (e) {
      console.warn('Failed to load header image for PDF:', e);
    }

    let startY = imageHeight + 10;
    doc.setFontSize(14);
    doc.text(reportTitle, 10, startY);
    startY = startY + 5;

    const tableColumns = this.tableHeaders.map((header: any) => header.display);
    let tableRows = filteredData.map((row: any) => Object.values(row));

    const totalRow: any[] = [];
    this.tableHeaders.forEach((header: any, index: number) => {
      if (index === 0) {
        totalRow.push('TOTAL');
      } else if (header.key === 'stock_available' || header.display === 'Stock Qty') {
        totalRow.push(Math.round(stockQtyTotal));
        // } else if (header.key === 'total_cost' || header.display === 'Stock Value') {
        //   totalRow.push(this.formatNumber(stockValueTotal));
      } else {
        totalRow.push('');
      }
    });

    tableRows.push(totalRow);

    const columnStyles: any = {};
    for (let i = 0; i < tableColumns.length; i++) {
      columnStyles[i] = { cellWidth: 'wrap' };
    }

    columnStyles[2] = { cellWidth: 'wrap', halign: 'center' };

    (doc as any).autoTable({
      head: [tableColumns],
      body: tableRows,
      startY: startY,
      styles: { fontSize: 5, overflow: 'linebreak' },
      columnStyles: columnStyles,
      theme: 'grid',
    });

    doc.save(filename);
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

  getGrandTotal() {
    this.groupedLPOData = Object.values(
      this.dataList.reduce((acc: any, curr: any) => {
        acc[curr.lpo_date] = acc[curr.lpo_date] || { date: curr.lpo_date, total: 0, items: [] };
        acc[curr.lpo_date].total += curr.amount;
        acc[curr.lpo_date].items.push(curr);
        return acc;
      }, {})
    );
  }

  openAddModal(type: string, index: any = ''): void {
    if (type == 'warehouse' && this.isWarehouseLocked) {
      return;
    }

    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == 'items') {
      modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.item_listed = 3;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        let item_id = item.id;
        this.model.item_no = item.item_no;
        this.model.item_id = item_id;
        modalRef.close();
      });
    } else if (type == 'warehouse') {
      modalRef = this.mService.open(FindwhseComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.warehouse_id = item.id;
        this.warehouse = item;
        this.selectedWarehouses = [item];
        modalRef.close();
      });
    }
  }

  formatNumber(value: any): string {
    if (value !== null && value !== undefined && value !== '') {
      return parseFloat(value).toFixed(3);
    }
    return '';
  }


  viewDocument(item: any) {
    this.modalService.viewDocument('Items', item.id);
  }
}
