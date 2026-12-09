import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { LoadingService } from 'src/app/_services/loading.service';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { ModalService } from 'src/app/_services/modal.service';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindwhseComponent } from 'src/app/masters/warehouses/findwhse/findwhse.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';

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
  selector: 'app-stock-movement',

  templateUrl: './stock-movement.component.html',
  styleUrls: ['./stock-movement.component.scss']
})
export class StockMovementComponent implements OnInit {

  stockMovements: any = [];
  filters: any = {
    startDate: '',
    endDate: '',
    item_id: null,
    warehouse_id: null
  };

  model: any = {
    warehouse_id: null,
    item_id: null
  };

  warehouse: any = null;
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
    { key: 'item_cost', display: 'Item Cost', format: 'numberFormat' },
    // { key: 'running_cost', display: 'Running Cost', format: 'numberFormat' },
    { key: 'balance_stock_value', display: 'Balance Stock Value', format: 'numberFormat' },
    //{ key: 'average_rate', display: 'Average Rate', format: 'numberFormat' }
  ];

  options = { excel: true, title: 'Stock Movement Report', is_grandTotal: true };

  dataList: any = [];
  item: any = null;

    showHelp = false;
  isLoading = false;

  reportNotes: string[] = [
    'This report shows one row for each item in each warehouse. It tells you how much stock you started with, how much came in, how much went out, and how much is left at the end of the selected period, along with its cost and value.',
    'Opening Balance Qty is the closing stock of the previous day. For example, if the Start Date is 1 October, the opening is the stock left at the end of 30 September. If there was no stock entry before the Start Date, it shows 0.',
    'Received Quantity and Issued Quantity are the total quantities that came in and went out from the Start Date to the End Date (both dates included).',
    'Balance Quantity is the stock left after the last entry on or before the End Date. Normally: Opening Balance Qty + Received Quantity - Issued Quantity = Balance Quantity.',
    'Example: Opening 50 + Received 100 - Issued 30 = Balance 120.',
    'Opening and Balance are the stock figures recorded in the system when each entry was posted. If a document is entered later with an earlier date, the figures follow the order in which entries were posted, so a small difference from the formula above can appear.',
    'Item Cost and Balance Stock Value are taken from the last entry on or before the End Date.',
    'An item is listed only if it had a stock entry before the Start Date or any movement during the period. Choosing a warehouse or an item narrows the list. If no warehouse is chosen, each warehouse is shown as a separate row.'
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
      explanation: 'Closing stock of the previous day, that is, the stock left after the last entry dated before the Start Date. Shows 0 if there is no earlier entry.'
    },
    {
      column: 'Received Quantity',
      source: 'Stock records',
      explanation: 'Total quantity that came into the warehouse from the Start Date to the End Date.'
    },
    {
      column: 'Issued Quantity',
      source: 'Stock records',
      explanation: 'Total quantity that went out of the warehouse from the Start Date to the End Date.'
    },
    {
      column: 'Balance Quantity',
      source: 'Stock records',
      explanation: 'Stock left in the warehouse after the last entry on or before the End Date. It normally equals Opening Balance Qty + Received Quantity - Issued Quantity.'
    },
    {
      column: 'Item Cost',
      source: 'Stock records',
      explanation: 'The cost per unit recorded on the last entry on or before the End Date.'
    },
    {
      column: 'Balance Stock Value',
      source: 'Stock records',
      explanation: 'The total value of the remaining stock, as recorded on the last entry on or before the End Date.'
    }
  ];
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
    this.applyFilters();
  }

  setDefaultDates(): void {
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filters.startDate = startDate;
    this.filters.endDate = endDate;

    // const today = new Date();
    // const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    // this.filters.startDate = this.formatDateForInput(firstDayOfMonth);
    // this.filters.endDate = this.formatDateForInput(today);
  }

  formatDateForInput(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  applyFilters(): void {
    this.isLoading = true;
    this.loadingService.show();

    this.apiService.post('reports/getStockMovementReport', this.filters)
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

  // exportToExcel(): void {

  //   const filteredData = this.dataList.map((item: any) => {
  //     const { item_code, average_rate, ...rest } = item;
  //     return rest;
  //   });


  //   const workbook: XLSX.WorkBook = XLSX.utils.book_new();

  //   const excelData = [];

  //   excelData.push([`Stock Movement Report`]);
  //   excelData.push([`From: ${this.formatDate(this.filters.startDate)} To: ${this.formatDate(this.filters.endDate)}`]);
  //   if (this.warehouse) {
  //     excelData.push([`Warehouse: ${this.warehouse.name}`]);
  //   }
  //   excelData.push([]);


  //   const formattedHeaders = Object.keys(filteredData[0] || {}).map(header => 
  //     this.formatHeaderName(header)
  //   );
  //   excelData.push(formattedHeaders);


  //   filteredData.forEach(row => {
  //     excelData.push(Object.values(row));
  //   });


  //   const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet(excelData);


  //   const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');

  //   for (let row = 0; row < (this.warehouse ? 4 : 3); row++) {
  //     for (let col = range.s.c; col <= range.e.c; col++) {
  //       const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
  //       if (worksheet[cellAddress]) {

  //         worksheet[cellAddress].t = 's';
  //       }
  //     }
  //   }


  //   const headerRow = this.warehouse ? 4 : 3;
  //   for (let col = range.s.c; col <= range.e.c; col++) {
  //     const cellAddress = XLSX.utils.encode_cell({ r: headerRow, c: col });
  //     if (worksheet[cellAddress]) {
  //       worksheet[cellAddress].t = 's'; 
  //     }
  //   }

  //   XLSX.utils.book_append_sheet(workbook, worksheet, 'Stock Movement');

  //   const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  //   const filename = `StockMovementReport_${this.filters.startDate}_${this.filters.endDate}.xlsx`;
  //   this.saveAsExcelFile(excelBuffer, filename);
  // }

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


  // private saveAsExcelFile(buffer: any, fileName: string): void {
  //   const data: Blob = new Blob([buffer], {type: 'application/octet-stream'});
  //   FileSaver.saveAs(data, `${fileName}_${new Date().getTime()}.xlsx`);
  // }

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
      modalRef.close();
    });
  } 
  else if (type == "items") {  // ← CHANGE THIS LINE: Add 'if' after 'else'
    modalRef = this.mService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.item_listed = 1;
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      let item_id = item.id;
      this.model.item_id = item.id;
      this.filters.item_id = item.id;
      this.item = item;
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

  changeItem(item_no: string): void {
  if (!item_no || item_no.trim() === '') {
    this.model.item_id = null;
    this.item = null;
    this.filters.item_id = null;
    this.applyFilters();
  }
  }
  clearItem(): void {
  this.model.item_id = null;
  this.item = null;
  this.filters.item_id = null;
  this.applyFilters();
}
  
  clearWarehouse(): void {
    this.model.warehouse_id = '';
    this.warehouse = null;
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