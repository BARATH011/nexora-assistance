import { Component, OnInit, Input } from '@angular/core';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { LoadingService } from 'src/app/_services/loading.service';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-sales-delivery-report',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './sales-delivery-report.component.html',
  styleUrl: './sales-delivery-report.component.scss'
})
export class SalesDeliveryReportComponent implements OnInit {

  enableFlg: any = 0;
  dateError: string = '';
  dataList: any = [];
  searchIconActive: boolean = false;

  // Dropdown lists - these will be populated from the API
  company_list: any[] = [];
  branch_list: any[] = [];

  model: any = {
    startDate: '',
    endDate: '',
    status: 'All',
    customer_id: '',
    customer: null,
    item_no: '',
    company_id: '',
    branch_id: '',
  };

  statusOptions = [
    { value: 'All', label: 'All' },
    { value: 'Open', label: 'Open' },
    { value: 'Closed', label: 'Closed' },
    { value: 'Cancelled', label: 'Cancelled' },
  ];

  rowBtnConfig = [];

  tableHeaders = [
    { key: 'delivery_no', display: 'Delivery No' },
    { key: 'sales_employee_name', display: 'Sales Employee' },
    { key: 'item_no', display: 'Item No' },
    { key: 'item_name', display: 'Name' },
    { key: 'customer_name', display: 'Customer' },
    { key: 'company_name', display: 'Company' },
    { key: 'branch_name', display: 'Branch' },
    { key: 'warehouse_name', display: 'Warehouse' },
    { key: 'customer_order_no', display: 'Customer Order No' },
    { key: 'document_date', display: 'Doc Date', format: 'dateFormat' },
    { key: 'posting_date', display: 'Posting Date', format: 'dateFormat' },
    { key: 'due_date', display: 'Due Date', format: 'dateFormat' },
    { key: 'status', display: 'Status' },
  ];

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  constructor(
    private apiService: ApiService,
    private loadingService: LoadingService,
    private modalService: NgbModal,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    const currentDate = new Date();
    const lastMonth = new Date();
    lastMonth.setMonth(currentDate.getMonth() - 1);
    this.model.startDate = this.formatDateForInput(lastMonth);
    this.model.endDate = this.formatDateForInput(currentDate);
    this.loadDropdowns();
    this.applyFilters();
  }

  // ── Load company and branch dropdowns ──────────────────────────────────
  loadDropdowns(): void {
    this.apiService.get('common/getDropdownData').subscribe({
      next: (res) => {
        if (res?.data) {
          this.company_list = res.data.company_list || [];
          this.branch_list = res.data.branchshowroom_list || res.data.branch_list || [];
          console.log('Company list loaded:', this.company_list);
          console.log('Branch list loaded:', this.branch_list);
        }
      },
      error: (err) => {
        console.error('Dropdown error:', err);
        this.loadDropdownsFallback();
      }
    });
  }

  // Fallback method to load dropdowns from alternative endpoint
  loadDropdownsFallback(): void {
    this.apiService.get('salesdelivery/getDropdownData').subscribe({
      next: (res) => {
        if (res?.data) {
          this.company_list = res.data.company_list || [];
          this.branch_list = res.data.branchshowroom_list || res.data.branch_list || [];
        }
      },
      error: (err) => console.error('Fallback dropdown error:', err)
    });
  }

  // ── Customer search modal ──────────────────────────────────────────────
  openAddModal(type: string): void {
  const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
  let modalRef: any;

  if (type === 'customer') {
    modalRef = this.modalService.open(FindpartnerComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.partner_type = 'Customer';
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.onCustomerSelect(item);
      modalRef.close();
    });
  } else if (type === 'items') {
    modalRef = this.modalService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.item_listed = 1;
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      if (item && item.item_no) {
        this.model.item_no = item.item_no;
        this.applyFilters();
      }
      modalRef.close();
    });
  }
}

  onCustomerSelect(customer: any): void {
    this.model.customer_id = customer.id;
    this.model.customer = customer;
    this.applyFilters();
  }

  clearCustomer(): void {
    this.model.customer_id = '';
    this.model.customer = null;
    this.applyFilters();
  }

  toggleSearchIcon(val: boolean): void {
    this.searchIconActive = val;
  }

  // ── Dates ──────────────────────────────────────────────────────────────
  private formatDateForInput(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  validateDates(): void {
    this.dateError = '';
    if (this.model.startDate && this.model.endDate) {
      if (new Date(this.model.endDate) < new Date(this.model.startDate)) {
        this.dateError = 'To Date must be greater than or equal to From Date.';
      }
    }
  }

  // ── Apply filters ──────────────────────────────────────────────────────
  applyFilters(): void {
    this.validateDates();
    if (this.dateError) {
      this.toastr.error(this.dateError, 'Validation Error');
      return;
    }
    this.enableFlg = 1;
    this.loadData();
  }

  // ── Load Data ──────────────────────────────────────────────────────────
  loadData(): void {
    this.loadingService.show();
    
    const payload = {
        start_date: this.model.startDate,
        end_date: this.model.endDate,
        status: this.model.status,
        customer_id: this.model.customer_id || null,
        item_no: this.model.item_no || null,
        company_id: this.model.company_id || null,
        branch_id: this.model.branch_id || null
    };

    console.log('📤 Sending payload:', JSON.stringify(payload, null, 2));

    this.apiService.post('reports/getSalesDeliveryRegisterReport', payload)
        .subscribe({
            next: (response: any) => {
                console.log('📥 Full API Response:', response);
                
                if (response.status === 'success') {
                    this.dataList = response.data || [];
                    console.log('✅ Data loaded successfully:', this.dataList.length, 'records');
                    this.enableFlg = 1;
                    
                    if (this.dataList.length === 0) {
                        this.toastr.info('No records found for the selected criteria', 'Info');
                    } else {
                        this.toastr.success(`Found ${this.dataList.length} records`, 'Success');
                    }
                } else {
                    console.error('❌ API returned error status:', response);
                    this.toastr.error(response.message || 'Failed to load report data', 'Error');
                }
                this.loadingService.hide();
            },
            error: (error: any) => {
                console.error('❌ HTTP Error:', error);
                console.error('Error status:', error.status);
                console.error('Error message:', error.message);
                console.error('Error details:', error.error);
                
                let errorMessage = 'Error loading report data. Please try again.';
                if (error.status === 0) {
                    errorMessage = 'Network error. Please check your internet connection.';
                } else if (error.status === 404) {
                    errorMessage = 'API endpoint not found. Please check the URL.';
                } else if (error.status === 500) {
                    errorMessage = 'Server error. Please check the backend logs.';
                } else if (error.status === 408 || error.status === 504) {
                    errorMessage = 'Request timeout. The server is taking too long to respond.';
                }
                this.toastr.error(errorMessage, 'Error');
                this.loadingService.hide();
            }
        });
  }

  // ── Export ─────────────────────────────────────────────────────────────
  exportToExcel(): void {
    if (this.dataList.length === 0) {
      this.toastr.warning('No data to export', 'Warning');
      return;
    }

    const rows = this.dataList.map((item: any) => {
      const row: any = {};
      this.tableHeaders.forEach(h => {
        if (h.format === 'dateFormat') {
          row[h.display] = this.formatDate(item[h.key]);
        } else {
          row[h.display] = item[h.key] ?? '';
        }
      });
      return row;
    });
    
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = { Sheets: { data: ws }, SheetNames: ['data'] };
    const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    FileSaver.saveAs(
      new Blob([buf], { type: 'application/octet-stream' }),
      `SalesDeliveryRegister_${new Date().getTime()}.xlsx`
    );
    this.toastr.success('Export to Excel completed successfully', 'Success');
  }

  async exportToPDF(): Promise<void> {
    if (this.dataList.length === 0) {
      this.toastr.warning('No data to export to PDF', 'Warning');
      return;
    }

    const doc = new jsPDF('l', 'mm', 'a4');
    const title = `Sales Delivery Register (${this.formatDate(this.model.startDate)} - ${this.formatDate(this.model.endDate)})`;
    doc.setFontSize(13);
    doc.text(title, 10, 15);
    doc.setFontSize(9);
    doc.text(`Status: ${this.model.status}`, 10, 22);

    const cols = this.tableHeaders.map(h => h.display);
    const rows = this.dataList.map((item: any) =>
      this.tableHeaders.map(h => {
        if (h.format === 'dateFormat') return this.formatDate(item[h.key]);
        return item[h.key] ?? '';
      })
    );
    
    (doc as any).autoTable({
      head: [cols],
      body: rows,
      startY: 28,
      styles: { fontSize: 6, overflow: 'linebreak' },
      theme: 'grid',
    });
    
    doc.save(`SalesDeliveryRegister_${this.model.startDate}_${this.model.endDate}.pdf`);
    this.toastr.success('Export to PDF completed successfully', 'Success');
  }

  printPreview(): void {
    if (this.dataList.length === 0) {
      this.toastr.warning('No data to print', 'Warning');
      return;
    }

    const cols = this.tableHeaders.map(h => `<th>${h.display}</th>`).join('');
    const rowsHtml = this.dataList.map((item: any, idx: number) => {
      const cells = this.tableHeaders.map(h => {
        let val = item[h.key] ?? '';
        if (h.format === 'dateFormat') val = this.formatDate(val);
        return `<td>${val}</td>`;
      }).join('');
      return `<tr><td>${idx + 1}</td>${cells}</tr>`;
    }).join('');

    const w = window.open('', '', 'height=800,width=1400');
    w!.document.write(`
      <html><head><title>Sales Delivery Register</title>
      <style>
        body { font-family: Arial, sans-serif; font-size: 10px; }
        h3 { text-align: center; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { border: 1px solid #000; padding: 4px; text-align: center; }
        th { background: #4472C4; color: #fff; }
      </style></head><body>
      <h3>Sales Delivery Register<br>
        <small>${this.formatDate(this.model.startDate)} - ${this.formatDate(this.model.endDate)} | Status: ${this.model.status}</small>
      </h3>
      <table>
        <thead><tr><th>#</th>${cols}</tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <p style="text-align: center; margin-top: 20px; font-size: 9px; color: #999;">
        Generated on: ${new Date().toLocaleString()}
      </p>
      </body></html>
    `);
    w!.document.close();
    w!.focus();
    w!.print();
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit'
    });
  }
}