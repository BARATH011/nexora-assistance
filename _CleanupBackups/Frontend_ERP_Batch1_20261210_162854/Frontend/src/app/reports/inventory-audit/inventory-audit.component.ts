import { Component, Input } from '@angular/core';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { AdditemComponent } from 'src/app/masters/items/additem/additem.component';
import { ViewItemComponent } from 'src/app/masters/items/view-item/view-item.component';
import { AddwarehouseComponent } from 'src/app/masters/warehouses/addwarehouse/addwarehouse.component';
import { ViewissueComponent } from 'src/app/material/issue/viewissue/viewissue.component';
import { ViewinvoiceComponent } from 'src/app/purchase/ap-invoice/viewinvoice/viewinvoice.component';
import { ViewreceiptComponent } from 'src/app/purchase/goodsreceipt/viewreceipt/viewreceipt.component';
import { VieworderComponent } from 'src/app/purchase/orders/vieworder/vieworder.component';
import { ViewquoteComponent } from 'src/app/purchase/quotation/viewquote/viewquote.component';
import { ViewinvoiceComponent as SalesInvoice } from 'src/app/sales/ar-invoice/viewinvoice/viewinvoice.component';
import { ViewdeliveryComponent } from 'src/app/sales/delivery/viewdelivery/viewdelivery.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ViewreceiptComponent as ViewmaterialreceiptComponent } from 'src/app/material/mreceipt/viewreceipt/viewreceipt.component';
import { ViewtransferComponent } from 'src/app/material/transfer/viewtransfer/viewtransfer.component';

import * as XLSX from 'xlsx';
//import * as FileSaver from 'file-saver';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { FormBuilder, FormGroup } from '@angular/forms';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { saveAs } from 'file-saver';
import { LoadingService } from 'src/app/_services/loading.service';

@Component({
  selector: 'app-inventory-audit',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './inventory-audit.component.html',
  styleUrl: './inventory-audit.component.scss'
})
export class InventoryAuditComponent {
  buttonConfig = {
    name: 'Add New',
    onclickevent: () => this.addNew()
  };
  dateFrom: string;
  dateTo: string;
  currency: string = 'Omani Rial';
  items: string = 'FG001';
  warehouses: string = 'All';


  auditData = [

  ];
  model: any = { dateFrom: '', dateTo: '', currency: '', item_id: 'All', warehouse_id: 'All' };
  showChildren: boolean = false;
  filteredWarehouses: any[];
  currency_list: any;
  warehouse_list: any;
  item_list: any;
  current_date = new Date();
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  constructor(private apiService: ApiService,
    private mService: NgbModal,
    private toastr: ToastrService,
    private loadingService: LoadingService 
  ) { }

  ngOnInit(): void {
    let startDate = this.current_date.toISOString().slice(0, 10);
    this.model.dateFrom = startDate;
    this.model.dateTo = startDate;
    this.filterWarehouses();
    this.getDropdownData();
    this.getAll(this.model);
  }

  filterWarehouses() {
    this.filteredWarehouses = this.auditData.filter(a => a.whse);
  }


  toggleExpand(item: any) {
    item.showChildren = !item.showChildren;
  }

  toggleWchild(whse: any) {
    whse.showWchild = !whse.showWchild;
  }

  expandAll() {
    this.auditData.forEach(item => {
      item.showChildren = item.whse ? false : true;
      if (item.warehouses) {
        // item.showWchild = true;
        item.warehouses.forEach(detail => detail.showWchild = true);
      }
      if (item.warehouses.details) {
        item.details.forEach(detail => detail.expanded = true);
      }
    });
  }

  collapseAll() {
    this.auditData.forEach(item => {
      item.showChildren = false;
      if (item.warehouses) {
        // item.showWchild = false;
        item.warehouses.forEach(detail => detail.showWchild = false);
      }
      if (item.warehouses?.details) {
        item.warehouses?.details.forEach(detail => detail.expanded = false);
      }
    });
  }

  ok() {
    // Implement ok button logic
  }
  addNew() {

  }

  // getDropdownData() {
  //   this.apiService.get('reports/getDropdownData')
  //     .subscribe(
  //       data => {
  //         //  console.log(data.message);
  //         var dataList = data.data;
  //         this.currency_list = dataList?.currency_list;
  //         this.warehouse_list = dataList?.warehouse_list;
  //         this.item_list = dataList?.item_list;

  //         //  console.log('this.country_list:'+JSON.stringify(this.country_list));
  //       });
  // }

  changeItems(model) {
    console.log(model);
    this.getAll(model)
  }

  getAll(model) {
    this.loadingService.show();
    this.apiService.post('reports/getInvAuditReport', model)
      .subscribe(
        data => {
          this.auditData = data.data;
          this.loadingService.hide(); 
        },
        error => {
          this.toastr.error('Error fetching data');
          this.loadingService.hide(); 
        }
      );
  }
  
  getDropdownData() {
    this.loadingService.show();
    this.apiService.get('reports/getDropdownData')
      .subscribe(
        data => {
          const dataList = data.data;
          this.currency_list = dataList?.currency_list;
          this.warehouse_list = dataList?.warehouse_list;
          this.item_list = dataList?.item_list;
          this.loadingService.hide();
        },
        error => {
          this.toastr.error('Error fetching dropdown data');
          this.loadingService.hide();
        }
      );
  }
  

  viewItemsDetails(item: any) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'xl'
    };

    const modalRef = this.mService.open(ViewItemComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.itemId = item;
  }

  viewWareHouse(item: any) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };

    const modalRef = this.mService.open(AddwarehouseComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.itemId = item;
  }

  viewDocument(item: any, document_type) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let comp;
    if (document_type == "purchase_receipt")
      comp = ViewreceiptComponent;
    else if (document_type == "purchase_invoice")
      comp = ViewinvoiceComponent;
    else if (document_type == "purchase_return")
      comp = SalesInvoice;
    else if (document_type == "sales_invoice")
      comp = SalesInvoice;
    else if (document_type == "sales_delivery")
      comp = ViewdeliveryComponent;

    else if (document_type == "material_receipt")
      comp = ViewmaterialreceiptComponent;
    else if (document_type == "material_issue")
      comp = ViewissueComponent;
    else if (document_type == "material_transfer")
      comp = ViewtransferComponent;

    const modalRef = this.mService.open(comp, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = item;
  }

  // exportToExcel(): void {
  //   const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(this.auditData);
  //   const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };
  //   const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  //   this.saveAsExcelFile(excelBuffer, 'InventoryAuditReport');
  // }

  // private saveAsExcelFile(buffer: any, fileName: string): void {
  //   const data: Blob = new Blob([buffer], { type: 'application/octet-stream' });
  //   FileSaver.saveAs(data, `${fileName}_${new Date().getTime()}.xlsx`);
  // }

  exportToExcel(): void {
    let dataToExport: any[] = [];

    this.auditData.forEach((item, index) => {
      dataToExport.push({
        '#': index + 1,
        'Item No.': item.item_no,
        'Description': item.name,
        'Warehouse': '',
        'System Date': '',
        'Posting Date': '',
        'Document': '',
        'Quantity': '',
        'Cost': '',
        'Trans. Value': '',
        'Cumulative Qty': '',
        'Cumulative Value': ''
      });

      if (item.showChildren && item.warehouses) {
        item.warehouses.forEach((whse) => {
          dataToExport.push({
            '#': '',
            'Item No.': '',
            'Description': '',
            'Warehouse': whse.code + '-' + whse.name,
            'System Date': '',
            'Posting Date': '',
            'Document': '',
            'Quantity': '',
            'Cost': '',
            'Trans. Value': '',
            'Cumulative Qty': '',
            'Cumulative Value': ''
          });

          if (whse.showWchild && whse.details) {
            whse.details.forEach((detail) => {
              dataToExport.push({
                '#': '',
                'Item No.': '',
                'Description': '',
                'Warehouse': '',
                'System Date': new Date(detail.document_date).toLocaleDateString(),
                'Posting Date': new Date(detail.posting_date).toLocaleDateString(),
                'Document': detail.document,
                'Quantity': detail.quantity,
                'Cost': detail.stock_price,
                'Trans. Value': detail.total_cost,
                'Cumulative Qty': detail.stock_available,
                'Cumulative Value': detail.item_cost
              });
            });
          }
        });
      }
    });

    // Convert JSON to worksheet
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(dataToExport);

    // Create a workbook and add the worksheet
    const workbook: XLSX.WorkBook = {
      Sheets: { 'Audit Report': worksheet },
      SheetNames: ['Audit Report']
    };

    // Write the file
    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const data: Blob = new Blob([excelBuffer], { type: 'application/octet-stream' });

    // Save the file
    saveAs(data, 'Audit_Report.xlsx');
  }


  printPreview(): void {
    let printContents = document.getElementById('auditTable')?.innerHTML;
    let popupWin = window.open('', '_blank', 'width=800,height=600');
  
    if (popupWin) {
      popupWin.document.open();
      popupWin.document.write(`
        <html>
          <head>
            <title>Print Preview</title>
            <style>
              body {
                font-family: Arial, sans-serif;
              }
              table {
                width: 100%;
                border-collapse: collapse;
              }
              th, td {
                border: 1px solid #ddd;
                padding: 8px;
                text-align: left;
              }
              th {
                background-color: #f2f2f2;
              }
              @media print {
                button {
                  display: none;
                }
              }
            </style>
          </head>
          <body>
            <h2>Audit Report</h2>
            ${printContents}
            <script>
            window.onload = function () { 
              window.print(); 
              setTimeout(() => { window.close(); }, 500); 
            }
          </script>
          </body>
        </html>
      `);
      popupWin.document.close();
    }
  }
  
}
