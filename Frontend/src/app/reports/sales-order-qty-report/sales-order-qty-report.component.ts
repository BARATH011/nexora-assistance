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
  selector: 'app-sales-order-qty-report',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './sales-order-qty-report.component.html',
  styleUrl: './sales-order-qty-report.component.scss'
})
export class SalesOrderQtyReportComponent implements OnInit {

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  enableFlg: any = 0;
  isLoading: boolean = false;
  dataList: any = [];
  searchIconActive: boolean = false;

  warehouse_list: any[] = [];

  // Filter model
  model: any = {
    item_no: '',
    warehouse_id: '',
    supplier_id: '',
    supplier: null,
  };

  imageUrl: string = 'assets/images/haima_header.png';

  tableHeaders = [
  { key: 'item_no', display: 'Item No' },
  { key: 'supplier_model', display: 'Supplier Model' },
  { key: 'item_name', display: 'Item Name' },
  { key: 'warehouse_name', display: 'Warehouse' },
  { key: 'supplier_name', display: 'Supplier Name' },
  { key: 'instock', display: 'In Stock' },
  { key: 'committed', display: 'Committed' },
  { key: 'bal', display: 'Balance' },
];

  showHelp = false;

  reportNotes: string[] = [
    'This report shows item stock quantity levels, reservations against open sales orders (Committed), and the free unreserved balance per warehouse.',
    'In Stock represents the physical quantity located in the specified warehouse.',
    'Committed represents quantities locked in unfulfilled sales orders awaiting dispatch.',
    'Balance represents net stock immediately available for new customer orders (In Stock - Committed).',
    'Filter inventory records by Item No, Warehouse, and Supplier.'
  ];

  columnGuide = [
    {
      column: 'Item No',
      source: 'Item master',
      explanation: 'The unique SKU / Item identification code.'
    },
    {
      column: 'Supplier Model',
      source: 'Item master',
      explanation: 'Manufacturer part number or supplier model identifier.'
    },
    {
      column: 'Item Name',
      source: 'Item master',
      explanation: 'The descriptive name of the item.'
    },
    {
      column: 'Warehouse',
      source: 'Warehouse master',
      explanation: 'The specific warehouse location holding the stock.'
    },
    {
      column: 'Supplier Name',
      source: 'Business partner master',
      explanation: 'The primary supplier or vendor associated with the item.'
    },
    {
      column: 'In Stock',
      source: 'Inventory records',
      explanation: 'Current physical on-hand quantity available in the warehouse.'
    },
    {
      column: 'Committed',
      source: 'Sales orders',
      explanation: 'Quantity committed/reserved across all open, unfulfilled sales orders.'
    },
    {
      column: 'Balance',
      source: 'Calculated (In Stock - Committed)',
      explanation: 'Net free uncommitted stock available for sales and fulfillment.'
    }
  ];

  rowBtnConfig = [];

  constructor(
    private apiService: ApiService,
    private loadingService: LoadingService,
    private modalService: NgbModal,
    private toastr: ToastrService
  ) { }

  ngOnInit(): void {
    this.loadDropdowns();
    this.applyFilters();
  }

  // ── Dropdowns ──────────────────────────────────────────────────────────
  loadDropdowns(): void {
    this.apiService.get('common/getDropdownData').subscribe({
      next: (res) => {
        if (res?.data) {
          this.warehouse_list = res.data.warehouse_list || [];
        }
      },
      error: (err) => console.error('Dropdown error:', err)
    });
  }

  // ── Modals ─────────────────────────────────────────────────────────────
  openAddModal(type: string): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    let modalRef: any;

    if (type === 'items') {
      modalRef = this.modalService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.item_listed = 1;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        if (item?.item_no) {
          this.model.item_no = item.item_no;
          this.applyFilters();
        }
        modalRef.close();
      });
    } else if (type === 'supplier') {
      modalRef = this.modalService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = 'Supplier';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.supplier = item;
        this.model.supplier_id = item.id;
        modalRef.close();
        this.applyFilters();
      });
    }
  }

  clearItemNo(): void {
    this.model.item_no = '';
    this.applyFilters();
  }

  clearSupplier(): void {
    this.model.supplier_id = '';
    this.model.supplier = null;
    this.applyFilters();
  }

  toggleSearchIcon(val: boolean): void {
    this.searchIconActive = val;
  }

  resetFilters(): void {
    this.model.item_no = '';
    this.model.warehouse_id = '';
    this.model.supplier_id = '';
    this.model.supplier = null;
    this.applyFilters();
  }

  // Apply filters
  applyFilters(): void {
    this.enableFlg = 1;
    this.loadData();
  }

  // ── Load Data ──────────────────────────────────────────────────────────
  loadData(): void {
    this.isLoading = true;
    this.loadingService.show();

    const payload = {
      item_no: this.model.item_no || null,
      warehouse_id: this.model.warehouse_id || null,
      supplier_id: this.model.supplier_id || null,
    };

    this.apiService.post('reports/getSalesOrderQtyReport', payload)
      .subscribe({
        next: (response: any) => {
          if (response.status === 'success') {
            this.dataList = response.data || [];
          } else if (response.data) {
            this.dataList = response.data.records || response.data || [];
          } else {
            this.dataList = [];
          }

          if (this.dataList.length === 0) {
            this.toastr.info('No records found for the selected criteria', 'Info');
          } else {
            this.toastr.success(`Found ${this.dataList.length} records`, 'Success');
          }
          this.isLoading = false;
          this.loadingService.hide();
        },
        error: (error: any) => {
          console.error('HTTP Error:', error);
          this.toastr.error('Failed to load data. Please try again.', 'Error');
          this.isLoading = false;
          this.loadingService.hide();
        }
      });
  }

  // Export to Excel
  exportToExcel(): void {
    const filteredData = this.dataList.map((item: any) => {
      const row: any = {};
      this.tableHeaders.forEach(header => {
        const h: any = header;
        if (h.condition) {
          row[header.display] = h.condition(item);
        } else {
          row[header.display] = item[header.key];
        }
      });
      return row;
    });

    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(filteredData);
    const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };
    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    this.saveAsExcelFile(excelBuffer, 'SalesOrderQtyReport');
  }

  private saveAsExcelFile(buffer: any, fileName: string): void {
    const data: Blob = new Blob([buffer], { type: 'application/octet-stream' });
    FileSaver.saveAs(data, `${fileName}_${new Date().getTime()}.xlsx`);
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

  async exportToPDF(): Promise<void> {
    const filteredData = this.dataList;
    const filename = 'SalesOrderQtyReport_' + new Date().getTime() + '.pdf';
    const title = 'Sales Order Qty Report';

    const doc = new jsPDF('p', 'mm', 'a4');

    const headerImage = await this.fetchBase64(this.imageUrl);
    const pageWidth = doc.internal.pageSize.getWidth();
    const imageHeight = 40;
    doc.addImage(headerImage, 'PNG', 0, 0, pageWidth, imageHeight);

    let startY = imageHeight + 10;

    doc.setFontSize(14);
    doc.text(title, 10, startY);
    startY += 8;

    const tableColumns = this.tableHeaders.map(header => header.display);
    const tableRows = filteredData.map(row =>
      this.tableHeaders.map(header => {
        if ('condition' in header && (header as any).condition) return (header as any).condition(row);
        return row[header.key];
      })
    );

    const columnStyles = {};
    for (let i = 0; i < tableColumns.length; i++) {
      columnStyles[i] = { cellWidth: 'wrap' };
    }

    (doc as any).autoTable({
      head: [tableColumns],
      body: tableRows,
      startY: startY,
      styles: { fontSize: 7, overflow: 'linebreak' },
      columnStyles: columnStyles,
      theme: 'grid',
    });

    doc.save(filename);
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
        printWindow.document.write(`<style>body { font-family: Arial, sans-serif; }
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
}