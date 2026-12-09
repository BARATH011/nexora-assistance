import { Component, Input, OnInit } from '@angular/core';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

import { ApiService } from 'src/app/_services/api.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { TabService } from 'src/app/_services/tab.service';

import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';

@Component({
  selector: 'app-sales-quotation-report',
  templateUrl: './sales-quotation-report.component.html',
  styleUrl: './sales-quotation-report.component.scss',
})
export class SalesQuotationReportComponent implements OnInit {
  imageUrl: any = '../../assets/images/haima_header.png';

  model: any = {
    startDate: '',
    endDate: '',
    company_id: 'All',
    // status: 'All',
    sales_employee_id: 'All',
  };

  companyList: any[] = [];
  salesEmployee: any = { name: '' };

  dateError: string = '';
  dataList: any[] = [];
  item_details: any;
  enableFlg: number = 0;
  isLoading: boolean = false;

  company_name: string = 'HAIMA EQUIPMENTS';

  tableHeaders = [
    { key: 'quotation_no', display: 'QUOTATION NO' },
    { key: 'name', display: 'NAME' },
    { key: 'company', display: 'COMPANY' },
    { key: 'sales_executive', display: 'SALES EXECUTIVE' },
    { key: 'enquiry_date', display: 'ENQUIRY DATE', format: 'date' },
  ];

  showHelp = false;

  reportNotes: string[] = [
    'This report lists customer sales quotations generated across the system along with customer and enquiry tracking details.',
    'Filter quotations by Date range (From Date to To Date), Quotation Status, Company, and Sales Executive.',
    'Use Export to Excel, Print Preview, or PDF to download and export the quotation records.'
  ];

  columnGuide = [
    {
      column: 'QUOTATION NO',
      source: 'Sales Quotation header',
      explanation: 'The unique reference number of the sales quotation.'
    },
    {
      column: 'NAME',
      source: 'Business partner master',
      explanation: 'The customer or prospective client to whom the quotation was issued.'
    },
    {
      column: 'COMPANY',
      source: 'Company / Branch master',
      explanation: 'The operating company entity issuing the quotation.'
    },
    {
      column: 'SALES EXECUTIVE',
      source: 'Employee master',
      explanation: 'The sales representative managing the quotation.'
    },
    {
      column: 'ENQUIRY DATE',
      source: 'Sales Quotation document',
      explanation: 'The date on which the initial enquiry or quotation was created.'
    }
  ];

  public userPermissions: any = {};

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  constructor(
    private apiService: ApiService,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private modalService: NgbModal,
  ) {
    const companyPDF = this.tabService.getCompanyPDFheaderfooter();

    if (companyPDF) {
      this.imageUrl = companyPDF.pdf_header;
      this.company_name = companyPDF.company_name || 'HAIMA EQUIPMENTS';
    }
  }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(
      this.menuId,
    );

    this.setDefaultDates();
    this.loadDropdownData();
    this.applyFilters();
  }

  private setDefaultDates(): void {
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    this.model.startDate = this.formatDateForInput(firstDayOfMonth);
    this.model.endDate = this.formatDateForInput(today);
  }

  private formatDateForInput(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  private loadDropdownData(): void {
    this.apiService.get('common/getDropdownData').subscribe({
      next: (data: any) => {
        const dataList = data.data;
        this.companyList = dataList?.company_list || [];
      },
      error: (error) => {
        console.error('Error loading dropdown data:', error);
      },
    });
  }

  validateDates(): void {
    const startDate = new Date(this.model.startDate);
    const endDate = new Date(this.model.endDate);

    this.dateError =
      endDate < startDate
        ? 'To Date must be greater than or equal to From Date'
        : '';
  }

  openAddModal(type: string): void {
    const modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg',
    };

    if (type === 'sales_employee') {
      const modalRef = this.modalService.open(FindempComponent, modalOptions);

      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.method = 'AllEmployee';

      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.salesEmployee = item;
        this.model.sales_employee_id = item.id;
        modalRef.close();
      });
    }
  }

  clearFilter(type: string): void {
    switch (type) {
      case 'sales_employee':
        this.salesEmployee = { name: '' };
        this.model.sales_employee_id = 'All';
        break;

      case 'company':
        this.model.company_id = 'All';
        break;

      // case 'status':
      //   this.model.status = 'All';
      //   break;
    }
  }

  resetFilters(): void {
    this.setDefaultDates();
    this.model.company_id = 'All';
    this.model.status = 'All';
    this.salesEmployee = { name: '' };
    this.model.sales_employee_id = 'All';
    this.dateError = '';
    this.applyFilters();
  }

  applyFilters(): void {
    if (this.dateError) {
      return;
    }

    this.enableFlg = 1;
    this.getSalesQuotationReport(this.model);
  }

  getSalesQuotationReport(filters: any): void {
    this.isLoading = true;
    this.loadingService.show();

    const payload = {
      fromDate: filters.startDate,
      toDate: filters.endDate,
      companyId:
        filters.company_id === 'All' ? null : Number(filters.company_id),
      // status: filters.status === 'All' ? null : filters.status,
      salesEmployeeId:
        filters.sales_employee_id === 'All'
          ? null
          : Number(filters.sales_employee_id),
      pageNumber: 1,
      pageSize: 50,
      search: '',
    };

    this.apiService.post('reports/getSalesQuotationReport', payload).subscribe({
      next: (res: any) => {
        this.enableFlg = 1;

        this.dataList = (res.data || []).map((item: any) => ({
          quotation_no: item.quotation_no,
          name: item.name,
          company: item.company,
          sales_executive: item.sales_executive,
          enquiry_date: this.formatDateForView(item.enquiry_date),
        }));

        this.item_details = res.totalRecords || 0;
        this.isLoading = false;
        this.loadingService.hide();

        console.log('✅ Sales Quotation Report Response:', this.dataList);
      },
      error: (error) => {
        console.error('Error fetching sales quotation report', error);
        this.dataList = [];
        this.isLoading = false;
        this.loadingService.hide();
      },
    });
  }

  formatDateForView(dateValue: any): string {
    if (!dateValue) return '';

    const date = new Date(dateValue);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    return `${day}-${month}-${year}`;
  }

  exportToExcel(): void {
    const reportName = 'Sales_Quotation_Report';

    this.iconButtonService.exportToExcelDetailed(
      this.dataList,
      reportName,
      this.tableHeaders,
      'date',
      this.model.startDate,
      this.model.endDate,
    );
  }

  private formatDateForExcel(dateStr: string): string {
    if (!dateStr) return '';

    const date = new Date(dateStr);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();

    return `${day}-${month}-${year}`;
  }

  async exportToPDF(): Promise<void> {
    const filename = `Sales_Quotation_Report_${this.formatDateForExcel(
      this.model.startDate,
    )}_to_${this.formatDateForExcel(this.model.endDate)}.pdf`;

    const title = `Sales Quotation Report (${this.formatDateForExcel(
      this.model.startDate,
    )} - ${this.formatDateForExcel(this.model.endDate)})`;

    const doc = new jsPDF('l', 'mm', 'a4');
    const headerImage = await this.fetchBase64(this.imageUrl);
    const pageWidth = doc.internal.pageSize.getWidth();
    const imageHeight = 40;

    doc.addImage(headerImage, 'PNG', 0, 0, pageWidth, imageHeight);

    let startY = imageHeight + 10;

    doc.setFontSize(14);
    doc.text(title, pageWidth / 2, startY, { align: 'center' });

    startY += 10;

    const tableColumns = this.tableHeaders.map((header) => header.display);

    const tableRows = this.dataList.map((item) => {
      return this.tableHeaders.map((header) => {
        let value = item[header.key];

        if (header.format === 'date' && value) {
          value = this.formatDateForExcel(value);
        }

        return value || '';
      });
    });

    (doc as any).autoTable({
      head: [tableColumns],
      body: tableRows,
      startY: startY,
      styles: {
        fontSize: 8,
        overflow: 'linebreak',
        cellPadding: 2,
      },
      headStyles: {
        fillColor: [167, 227, 235],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        fontSize: 8,
      },
      theme: 'grid',
      margin: { left: 5, right: 5 },
    });

    doc.save(filename);
  }

  printPreview(): void {
    const section = document.getElementById('printSection');

    if (!section) return;

    section.classList.remove('hide');

    const printWindow = window.open('', '', 'height=600,width=800');

    if (printWindow) {
      printWindow.document.write(this.getPrintHTML(section));
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
      section.classList.add('hide');
    }
  }

  private getPrintHTML(section: HTMLElement): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Print Preview</title>
          <style>
            body { font-family: Arial, sans-serif; }
            .report-table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 20px;
              border: 1px solid #000;
            }
            .report-table th,
            .report-table td {
              text-align: left;
              padding: 6px;
              border: 1px solid #000;
              font-size: 10px;
            }
            .report-table th {
              background-color: #A7E3EB;
              font-weight: bold;
            }
            @media print {
              body { margin: 0; padding: 0; }
              .report-table { font-size: 8px; }
            }
          </style>
        </head>
        <body>${section.outerHTML}</body>
      </html>
    `;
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
}