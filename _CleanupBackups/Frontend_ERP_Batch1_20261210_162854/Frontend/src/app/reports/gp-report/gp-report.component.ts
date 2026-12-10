import { Component, OnInit, Input } from '@angular/core';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { UserAccessService } from 'src/app/_services/user-access.service';

@Component({
  selector: 'app-gp-report',
  templateUrl: './gp-report.component.html',
  styleUrl: './gp-report.component.scss'
})
export class GpReportComponent implements OnInit {

  current_date = new Date();

  filters: any = {
    startDate: '',
    endDate: '',
    branch_id: 'All',
    employee_id: 'All',
    customer_id: 'All'
  };

  branches: any[] = [];
  employees: any[] = [];
  customers: any[] = [];

  dataList: any[] = [];
  public userPermissions: any = {};
  enableFlg: number = 0;
  isLoading: boolean = false;

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  constructor(
    private apiService: ApiService,
    private userAccessService: UserAccessService,
  ) { }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title + " - Reports";

    this.filters.startDate = this.getStartOfYear();
    this.filters.endDate = this.current_date.toISOString().slice(0, 10);

    this.loadBranches();
    this.loadEmployees();
    this.loadCustomers();
  }

  // ---- Date helpers ----
  getStartOfYear(): string {
    const date = new Date(this.current_date.getFullYear(), 0, 1, 6);
    return date.toISOString().slice(0, 10);
  }

  onStartDateChange(event: any): void {
    this.filters.startDate = event.target.value;
  }

  onEndDateChange(event: any): void {
    this.filters.endDate = event.target.value;
  }
  // -----------------------

  loadBranches(): void {
    this.apiService.get('branch-details/getDropdownData').subscribe(
      (res: any) => { this.branches = res?.data.company_list || res || []; },
      (err) => console.error('Failed to load branches:', err)
    );
  }

  loadEmployees(): void {
    this.apiService.get('employee/getDropdownData').subscribe(
      (res: any) => { this.employees = res?.data || res || []; },
      (err) => console.error('Failed to load employees:', err)
    );
  }

  loadCustomers(): void {
    this.apiService.get('customer/getDropdownData').subscribe(
      (res: any) => { this.customers = res?.data || res || []; },
      (err) => console.error('Failed to load customers:', err)
    );
  }

  onBranchChange(event: any): void {
    this.filters.branch_id = event.target.value;
  }

  onEmployeeChange(event: any): void {
    this.filters.employee_id = event.target.value;
  }

  onCustomerChange(event: any): void {
    this.filters.customer_id = event.target.value;
  }

  applyFilters(): void {
    this.enableFlg = 1;
    this.getGpReport(this.filters);
  }

  getGpReport(filters: any): void {
    this.isLoading = true;
    this.apiService.post('reports/getGpReport', filters)
      .subscribe(
        (response: any) => {
          const payload = response?.data || {};
          this.dataList = payload.data || payload || [];
          this.enableFlg = 1;
          this.isLoading = false;
        },
        (error) => {
          console.error('Error fetching GP report:', error);
          this.isLoading = false;
        }
      );
  }

  // ---- Derived totals ----
  getGpPercent(item: any): number {
    if (!item.sales_value) return 0;
    return (item.gp / item.sales_value) * 100;
  }

  getTotalSalesValue(): number {
    return this.dataList.reduce((sum, item) => sum + (item.sales_value || 0), 0);
  }

  getTotalPurchaseCost(): number {
    return this.dataList.reduce((sum, item) => sum + (item.purchase_cost || 0), 0);
  }

  getTotalGp(): number {
    return this.dataList.reduce((sum, item) => sum + (item.gp || 0), 0);
  }

  getGrandGpPercent(): number {
    const totalSales = this.getTotalSalesValue();
    if (!totalSales) return 0;
    return (this.getTotalGp() / totalSales) * 100;
  }

  // ---- Excel export ----
  exportToExcel(): void {
    const excelData = this.prepareExcelData();
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(excelData, { skipHeader: true });

    XLSX.utils.sheet_add_aoa(worksheet, [['GP REPORT']], { origin: 'A1' });
    XLSX.utils.sheet_add_aoa(worksheet, [[
      'SNO', 'BRANCH', 'EMPLOYEE CODE', 'EMPLOYEE', 'CUSTOMER CODE',
      'CUSTOMER NAME', 'IN NO', 'SALES VALUE', 'PURCHASE COST', 'GP', 'GP %'
    ]], { origin: 'A3' });

    const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };
    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    this.saveAsExcelFile(excelBuffer, 'GPReport');
  }

  prepareExcelData(): any[] {
    const excelData: any[] = [];
    this.dataList.forEach((item, index) => {
      excelData.push({
        sno: index + 1,
        branch: item.branch_name,
        employee_code: item.employee_code,
        employee: item.employee_name,
        customer_code: item.customer_code,
        customer_name: item.customer_name,
        in_no: item.in_no,
        sales_value: item.sales_value,
        purchase_cost: item.purchase_cost,
        gp: item.gp,
        gp_percent: this.getGpPercent(item)
      });
    });
    return excelData;
  }

  private saveAsExcelFile(buffer: any, fileName: string): void {
    const data: Blob = new Blob([buffer], { type: 'application/octet-stream' });
    FileSaver.saveAs(data, `${fileName}_${new Date().getTime()}.xlsx`);
  }

  print(): void {
    const printContents = document.getElementById('gpTable').outerHTML;
    const originalContents = document.body.innerHTML;
    document.body.innerHTML = printContents;
    window.print();
    document.body.innerHTML = originalContents;
    window.location.reload();
  }
}