// import { Component, OnInit, Input } from '@angular/core';
// import * as XLSX from 'xlsx';
// import * as FileSaver from 'file-saver';
// import { ApiService } from 'src/app/_services/api.service';
// import { UserAccessService } from 'src/app/_services/user-access.service';

// interface PurchaseOrder {
//   poNumber: string;
//   date: string;
//   supplier: string;
//   itemDescription: string;
//   quantity: number;
//   unitPrice: number;
//   totalAmount: number;
//   status: string;
//   expectedDeliveryDate: string;
//   deliveryStatus: string;
//   remarks: string;
// }

// @Component({
//   selector: 'app-expenditure-report',
//   templateUrl: './expenditure-report.component.html',
//   styleUrl: './expenditure-report.component.scss'
// })
// export class ExpenditureReportComponent implements OnInit {

//   filters: any = {
//     search: '',
//     startDate: '2024-01-01',
//     endDate: '2024-08-08',
//     status: 'All',
//     period: 'monthly'
//   };

//   rowBtnConfig = [];
//   tableHeaders: any[] = [];
//   dataList: any = [];
//   public userPermissions: any = {};
//   enableFlg: number = 0;
//   level_list: any = [1, 2, 3, 4, 5];
//   periodOptions = ['monthly', 'quarterly', 'half-yearly', 'yearly'];
//   monthColumns: string[] = [];

//   @Input() state: any;
//   @Input('itemId') itemId!: number;
//   @Input('tabId') tabId!: number;
//   @Input('tabFlg') tabFlg!: number;
//   @Input('title') title!: string;
//   @Input('menuId') menuId!: number;

//   constructor(
//     private apiService: ApiService,
//     private userAccessService: UserAccessService,
//   ) { }

//   ngOnInit(): void {
//     this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
//     this.title = this.userPermissions.title + " - Reports";
//     this.generateMonthColumns();
//   }

//   // Helper method to sanitize month names for object keys
//   getMonthKey(month: string): string {
//     return month.replace(/\s/g, '_');
//   }

//   // Get value for a specific month from an item
//   getMonthValue(item: any, month: string): number {
//     const key = this.getMonthKey(month);
//     return item[key] || 0;
//   }

//   generateMonthColumns(): void {
//     const startDate = new Date(this.filters.startDate);
//     const endDate = new Date(this.filters.endDate);
//     this.monthColumns = [];

//     if (this.filters.period === 'monthly') {
//       let current = new Date(startDate);
//       while (current <= endDate) {
//         this.monthColumns.push(this.getMonthName(current));
//         current.setMonth(current.getMonth() + 1);
//       }
//     } else if (this.filters.period === 'quarterly') {
//       let current = new Date(startDate);
//       while (current <= endDate) {
//         this.monthColumns.push(this.getQuarterName(current));
//         current.setMonth(current.getMonth() + 3);
//       }
//     } else if (this.filters.period === 'half-yearly') {
//       let current = new Date(startDate);
//       while (current <= endDate) {
//         this.monthColumns.push(this.getHalfYearName(current));
//         current.setMonth(current.getMonth() + 6);
//       }
//     } else if (this.filters.period === 'yearly') {
//       let current = new Date(startDate);
//       while (current <= endDate) {
//         this.monthColumns.push(current.getFullYear().toString());
//         current.setFullYear(current.getFullYear() + 1);
//       }
//     }

//     this.updateTableHeaders();
//   }

//   getMonthName(date: Date): string {
//     return date.toLocaleString('default', { month: 'short' }) + ' ' + date.getFullYear();
//   }

//   getQuarterName(date: Date): string {
//     const quarter = Math.floor(date.getMonth() / 3) + 1;
//     return 'Q' + quarter + ' ' + date.getFullYear();
//   }

//   getHalfYearName(date: Date): string {
//     const half = date.getMonth() < 6 ? 'H1' : 'H2';
//     return half + ' ' + date.getFullYear();
//   }

//   updateTableHeaders(): void {
//     this.tableHeaders = [
//       { key: 'account_name', display: 'Account Name' }
//     ];

//     this.monthColumns.forEach(month => {
//       this.tableHeaders.push({ 
//         key: this.getMonthKey(month), 
//         display: month 
//       });
//     });

//     this.tableHeaders.push({ key: 'total', display: 'Total' });
//   }

//   onPeriodChange(period: string): void {
//     this.filters.period = period;
//     this.generateMonthColumns();
//     this.getBalanceSheet(this.filters);
//   }

//   exportToExcel(): void {
//     const excelData = this.prepareExcelData();
//     const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(excelData);
//     const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };
//     const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
//     this.saveAsExcelFile(excelBuffer, 'ExpenditureReport');
//   }

//   prepareExcelData(): any[] {
//     const excelData: any[] = [];
//     this.dataList.forEach(item => {
//       const row: any = {
//         'Account Name': item.account_name
//       };
      
//       this.monthColumns.forEach(month => {
//         row[month] = this.getMonthValue(item, month);
//       });
      
//       row['Total'] = this.getTotalForItem(item);
//       excelData.push(row);
//     });
//     return excelData;
//   }

//   private saveAsExcelFile(buffer: any, fileName: string): void {
//     const data: Blob = new Blob([buffer], { type: 'application/octet-stream' });
//     FileSaver.saveAs(data, `${fileName}_${new Date().getTime()}.xlsx`);
//   }

//   print(): void {
//     const printContents = document.getElementById('poTable').outerHTML;
//     const originalContents = document.body.innerHTML;
//     document.body.innerHTML = printContents;
//     window.print();
//     document.body.innerHTML = originalContents;
//     window.location.reload();
//   }

//   onFilterChanged(filters: any): void {
//     this.enableFlg = 1;
//     filters.level = 5;
//     this.filters = filters;
//     this.generateMonthColumns();
//     this.getBalanceSheet(this.filters);
//   }

//   changeLevel(event: any) {
//     this.filters.level = event.target.value;
//     this.getBalanceSheet(this.filters);
//   }

//   getBalanceSheet(filters: any) {
//     this.apiService.post('reports/getBalanceSheet', filters)
//       .subscribe(
//         data => {
//           this.dataList = data.data;
//           this.processMonthData();
//           this.enableFlg = 1;
//         });
//   }

//   processMonthData(): void {
//     this.dataList.forEach(item => {
//       // Process month data for each item
//       this.monthColumns.forEach(month => {
//         const key = this.getMonthKey(month);
//         // If API returns month data, use it, otherwise distribute
//         if (this.monthColumns.length > 0) {
//           item[key] = item.total_balance / this.monthColumns.length;
//         }
//       });
      
//       // Process children recursively
//       if (item.children) {
//         item.children.forEach((child: any) => {
//           this.monthColumns.forEach(month => {
//             const key = this.getMonthKey(month);
//             child[key] = child.total_balance / this.monthColumns.length;
//           });
//           // Process deeper children
//           if (child.children) {
//             child.children.forEach((grandChild: any) => {
//               this.monthColumns.forEach(month => {
//                 const key = this.getMonthKey(month);
//                 grandChild[key] = grandChild.total_balance / this.monthColumns.length;
//               });
//             });
//           }
//         });
//       }
//     });
//   }

//   toggleExpand(item: any) {
//     item.showChildren = !item.showChildren;
//   }

//   toggleWchild(whse: any) {
//     whse.showWchild = !whse.showWchild;
//   }

//   expandAll() {
//     this.dataList.forEach(item => {
//       item.showChildren = item.children ? false : true;
//       if (item.children) {
//         item.children.forEach(detail => detail.showWchild = true);
//       }
//       if (item.children.details) {
//         item.children.forEach(detail => detail.expanded = true);
//       }
//     });
//   }

//   collapseAll() {
//     this.dataList.forEach(item => {
//       item.showChildren = false;
//       if (item.children) {
//         item.children.forEach(detail => detail.showWchild = false);
//       }
//       if (item.children?.children) {
//         item.children?.children.forEach(detail => detail.expanded = false);
//       }
//     });
//   }

//   getTotalBalanceForLevel(items: any[]): number {
//     return items.reduce((sum, item) => sum + (item.total_balance || 0) + (item.children ? this.getTotalBalanceForLevel(item.children) : 0), 0);
//   }

//   getGrandTotal(): number {
//     return this.getTotalBalanceForLevel(this.dataList);
//   }

//   getTotalForItem(item: any): number {
//     let total = 0;
//     this.monthColumns.forEach(month => {
//       total += this.getMonthValue(item, month);
//     });
//     return total;
//   }

//   getMonthTotal(month: string): number {
//     let total = 0;
//     this.dataList.forEach(item => {
//       total += this.getMonthValue(item, month);
//     });
//     return total;
//   }
// }
import { Component, OnInit, Input } from '@angular/core';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { UserAccessService } from 'src/app/_services/user-access.service';

@Component({
  selector: 'app-balance-sheet',
  templateUrl: './expenditure-report.component.html',
  styleUrl: './expenditure-report.component.scss'
})
export class ExpenditureReportComponent implements OnInit {

  statusList: any[] = [
    { label: "Annual Report", value: "Annual Report" },
    { label: "Quarterly Report", value: "Quarterly Report" },
    { label: "Monthly Report", value: "Monthly Report" },
    { label: "Periodic Report", value: "Periodic Report" }
  ];

  current_date = new Date();
  disabled_flg: boolean = true;

  filters: any = {
    startDate: '',
    endDate: '',
    report_type: 'Annual Report',
    branch_id: 'All',
    accountIds: 'All',
    period: 'monthly',
    level: 1
  };

  branches: any[] = [];

  rowBtnConfig = [];
  tableHeaders: any[] = [];
  dataList: any = [];
  public userPermissions: any = {};
  enableFlg: number = 0;
  level_list: any = [1, 2, 3, 4];
  periodOptions = ['monthly', 'quarterly', 'half-yearly', 'yearly'];
  monthColumns: string[] = [];
  isLoading: boolean = false;

  expenseAccounts: any[] = [];
  warehouses: any[] = [];
  expense_accounts: any[] = [];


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

    // this.loadExpenseAccounts();
    // this.loadWarehouses();
    this.loadExpense();
    this.loadBranches();
    // this.loadExpense();
    // this.getExpenditure(this.filters);
  }

  // ---- Date helpers (moved in from report-filter logic) ----
  getStartOfYear(): string {
    const date = new Date(this.current_date.getFullYear(), 0, 1, 6);
    return date.toISOString().slice(0, 10);
  }

  getStartOfMonth(): string {
    const date = new Date(this.current_date.getFullYear(), this.current_date.getMonth(), 1, 6);
    return date.toISOString().slice(0, 10);
  }

  getStartOfQuarter(): string {
    const month = this.current_date.getMonth();
    const quarterStartMonth = month - 3;
    const date = new Date(this.current_date.getFullYear(), quarterStartMonth, 1, 6);
    return date.toISOString().slice(0, 10);
  }

  onReportTypeChange(event: any): void {
    const report_type = event.target.value;
    this.filters.report_type = report_type;

    if (report_type === "Annual Report") {
      this.filters.startDate = this.getStartOfYear();
      this.disabled_flg = true;
    } else if (report_type === "Quarterly Report") {
      this.filters.startDate = this.getStartOfQuarter();
      this.disabled_flg = true;
    } else if (report_type === "Monthly Report") {
      this.filters.startDate = this.getStartOfMonth();
      this.disabled_flg = true;
    } else if (report_type === "Periodic Report") {
      this.filters.startDate = this.getStartOfMonth();
      this.disabled_flg = false;
    }
    this.filters.endDate = this.current_date.toISOString().slice(0, 10);
  }

  onStartDateChange(event: any): void {
    this.filters.startDate = event.target.value;
  }

  onEndDateChange(event: any): void {
    this.filters.endDate = event.target.value;
  }
  // -------------------------------------------------------

  loadExpenseAccounts(): void {
    this.apiService.get('chart-accounts/expense-children').subscribe(
      (res: any) => { this.expenseAccounts = res?.data || res || []; },
      (err) => console.error('Failed to load expense accounts:', err)
    );
  }

  loadWarehouses(): void {
    this.apiService.get('warehouses/getDropdownData').subscribe(
      (res: any) => { this.warehouses = res?.data.location_list || res || []; },
      (err) => console.error('Failed to load warehouses:', err)
    );
  }

   loadBranches(): void {
    this.apiService.get('branch-details/getDropdownData').subscribe(
      (res: any) => { this.branches = res?.data.company_list || res || []; },
      (err) => console.error('Failed to load branches:', err)
    );
  }

   loadExpense(): void {
    this.apiService.get('caccount/expense/account').subscribe(
      (res: any) => { this.expense_accounts = res?.data || res || []; },
      (err) => console.error('Failed to load expense accounts:', err)
    );
  }

  onExpenseAccountChange(event: any): void {
    // this.filters.warehouse_id = event.target.value;
    // const selectedIds = Array.from(event.target.selectedOptions).map((opt: any) => Number(opt.value));
    this.filters.accountIds = event.target.value;
  }

  onWarehouseChange(event: any): void {
    this.filters.warehouse_id = event.target.value;
  }

   onBranchChange(event: any): void {
    this.filters.branch_id = event.target.value;
    this.getExpenditure(this.filters);
  }

  onExpenseChange(event: any): void {
    this.filters.accountIds = event.target.value;
    this.getExpenditure(this.filters);
  }

  applyFilters(): void {
    this.enableFlg = 1;
    this.getExpenditure(this.filters);
  }

  getMonthKey(month: string): string {
    return month.replace(/\s/g, '_');
  }

  getMonthValue(item: any, month: string): number {
    const key = this.getMonthKey(month);
    return item[key] || 0;
  }

  onPeriodChange(period: string): void {
    this.filters.period = period;
    this.getExpenditure(this.filters);
  }

  exportToExcel(): void {
    const excelData = this.prepareExcelData();
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(excelData);
    const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };
    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    this.saveAsExcelFile(excelBuffer, 'ExpenditureReport');
  }

  prepareExcelData(): any[] {
    const excelData: any[] = [];
    this.dataList.forEach(item => {
      const row: any = { 'Account Name': item.account_name };
      this.monthColumns.forEach(month => { row[month] = this.getMonthValue(item, month); });
      row['Total'] = this.getTotalForItem(item);
      excelData.push(row);
    });
    return excelData;
  }

  private saveAsExcelFile(buffer: any, fileName: string): void {
    const data: Blob = new Blob([buffer], { type: 'application/octet-stream' });
    FileSaver.saveAs(data, `${fileName}_${new Date().getTime()}.xlsx`);
  }

  print(): void {
    const printContents = document.getElementById('poTable').outerHTML;
    const originalContents = document.body.innerHTML;
    document.body.innerHTML = printContents;
    window.print();
    document.body.innerHTML = originalContents;
    window.location.reload();
  }

  changeLevel(event: any): void {
    this.filters.level = event.target.value;
    this.getExpenditure(this.filters);
  }

  

  getExpenditure(filters: any): void {
    this.isLoading = true;
    this.apiService.post('reports/getExpenditure', filters)
      .subscribe(
        (response: any) => {
          const payload = response?.data || {};
          this.dataList = payload.data || [];
          this.monthColumns = payload.monthColumns || [];
          this.enableFlg = 1;
          this.isLoading = false;
        },
        (error) => {
          console.error('Error fetching expenditure:', error);
          this.isLoading = false;
        }
      );
  }

  toggleExpand(item: any): void {
    item.showChildren = !item.showChildren;
  }

  toggleWchild(whse: any): void {
    whse.showWchild = !whse.showWchild;
  }

  expandAll(): void {
    this.dataList.forEach((item: any) => {
      item.showChildren = true;
      if (item.children) {
        item.children.forEach((detail: any) => {
          detail.showWchild = true;
          if (detail.children) detail.children.forEach((child: any) => child.expanded = true);
        });
      }
    });
  }

  collapseAll(): void {
    this.dataList.forEach((item: any) => {
      item.showChildren = false;
      if (item.children) {
        item.children.forEach((detail: any) => {
          detail.showWchild = false;
          if (detail.children) detail.children.forEach((child: any) => child.expanded = false);
        });
      }
    });
  }

  getTotalBalanceForLevel(items: any[]): number {
    return items.reduce((sum, item) => sum + (item.total_balance || 0) + (item.children ? this.getTotalBalanceForLevel(item.children) : 0), 0);
  }

  getGrandTotal(): number {
    return this.getTotalBalanceForLevel(this.dataList);
  }

  getTotalForItem(item: any): number {
    let total = 0;
    this.monthColumns.forEach(month => { total += this.getMonthValue(item, month); });
    return total;
  }

  getMonthTotal(month: string): number {
    let total = 0;
    this.dataList.forEach((item: any) => { total += this.getMonthValue(item, month); });
    return total;
  }
}