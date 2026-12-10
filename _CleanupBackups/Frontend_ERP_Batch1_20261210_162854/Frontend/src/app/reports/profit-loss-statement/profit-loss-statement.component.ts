import { Component, OnInit, Input } from '@angular/core';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { UserAccessService } from 'src/app/_services/user-access.service';


@Component({
  selector: 'app-profit-loss-statement',
  // standalone: true,
  // imports: [],
  templateUrl: './profit-loss-statement.component.html',
  styleUrl: './profit-loss-statement.component.scss'
})
export class ProfitLossStatementComponent implements OnInit {


  filters: any = {
    search: '',
    startDate: '2024-01-01',
    endDate: '2024-08-08',
    status: 'All'
  };

  rowBtnConfig = [

  ];

  tableHeaders = [
    // {key:'id', display:'#'},
    { key: 'account_name', display: 'Account Name' },

    { key: 'balance', display: 'Balance' },
    { key: 'balance', display: 'Year-to-Date' },
    // 
  ];
  dataList: any = [];
  //private menuId = 111; // The ID for this menu
  public userPermissions: any = {};
  //title: any;
  enableFlg: number = 0;
  level_list: any = [1, 2, 3, 4, 5];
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
    //this.title = this.userPermissions.title + " - Reports";
    //this.onFilterChanged(this.filters)
  }

  exportToExcel(): void {
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(this.dataList);
    const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };
    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    this.saveAsExcelFile(excelBuffer, 'PurchaseOrderRegister');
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

  onFilterChanged(filters: any): void {

    this.enableFlg = 1;
    filters.level = 5;
    this.filters = filters;
    this.getBalanceSheet(this.filters);

  }


  changeLevel(event: any) {
    this.filters.level = event.target.value;
    this.getBalanceSheet(this.filters);
  }
  getBalanceSheet(filters: any) {
    this.apiService.post('reports/getProfitLossStatement', filters)
      .subscribe(
        data => {

          this.dataList = data.data;
          this.enableFlg = 1;
        });
  }



  toggleExpand(item: any) {
    item.showChildren = !item.showChildren;
  }

  toggleWchild(whse: any) {
    whse.showWchild = !whse.showWchild;
  }

  expandAll() {
    this.dataList.forEach(item => {
      item.showChildren = item.children ? false : true;
      if (item.children) {
        // item.showWchild = true;
        item.children.forEach(detail => detail.showWchild = true);
      }
      if (item.children.details) {
        item.children.forEach(detail => detail.expanded = true);
      }
    });
  }

  collapseAll() {
    this.dataList.forEach(item => {
      item.showChildren = false;
      if (item.children) {
        // item.showWchild = false;
        item.children.forEach(detail => detail.showWchild = false);
      }
      if (item.children?.children) {
        item.children?.children.forEach(detail => detail.expanded = false);
      }
    });
  }

getTotalBalanceForLevel(items: any[]): number {
    // Parent already has rolled-up balance from SP — just sum direct children's own balance
    return items.reduce((sum, item) => sum + (item.total_balance || 0), 0);
    // No recursion — the SP already rolled up deeper levels into total_balance
}
  getTotalCreditForLevel(items: any[]): number {
    return items.reduce((sum, item) => sum + (item.total_credit || 0) + (item.children ? this.getTotalCreditForLevel(item.children) : 0), 0);
  }
getTotalDebitForLevel(items: any[]): number {
    return items.reduce((sum, item) => 
        sum + (item.total_debit || 0),  // ← was incorrectly using total_balance
    0);
}

  // Compute grand total for entire dataList
  getGrandTotal(): number {
    return this.getTotalBalanceForLevel(this.dataList);
  }
}
