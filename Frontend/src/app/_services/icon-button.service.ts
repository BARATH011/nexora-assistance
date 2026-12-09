import { Injectable, ElementRef, Injector } from '@angular/core';
import { ApiService } from './api.service';
import { Router } from '@angular/router';
import * as XLSX from 'xlsx';
import * as ExcelJS from 'exceljs';

import * as FileSaver from 'file-saver';
import { BehaviorSubject, Observable } from 'rxjs';
// import { TaxInvoiceComponent } from '../reports/tax-invoice/tax-invoice.component';
import { TabService } from './tab.service';
// import { DeliveryOrderComponent } from '../reports/delivery-order/delivery-order.component';
// import { PurchaseOrderComponent } from '../reports/purchase-order/purchase-order.component';
// import { JobacardSheetComponent } from '../maintenance/jobacard-sheet/jobacard-sheet.component';
// import { MaintenancecarriedSheetComponent } from '../maintenance/maintenancecarried-sheet/maintenancecarried-sheet.component';
// import { PurchaseInvoicePdfComponent } from '../reports/purchase-invoice-pdf/purchase-invoice-pdf.component';

@Injectable({
  providedIn: 'root',
})
export class IconButtonService {
  isReadOnly: boolean = false;
  model: any = {};
  current_date: any = new Date();

  private modelSubject = new BehaviorSubject<any>(null); // Holds the latest model data
  model$: Observable<any> = this.modelSubject.asObservable(); // Public observable for components to subscribe
  default_branch_id: string;
  // company_name: any;

    // Add a private property to hold the lazy-loaded TabService
  private _tabService: TabService | null = null;

  company_name: any = null;   // Will be loaded lazily

  constructor(
    private apiService: ApiService,
    private router: Router,
    // private tabService: TabService,
    private injector: Injector,
  ) {
    this.default_branch_id = localStorage.getItem('default_company_id');
    // let companyPDF = this.tabService.getCompanyPDFheaderfooter();
    // if (companyPDF) {
    //   this.company_name = companyPDF.company_name;
    // }
    // Create a getter that lazy-loads TabService only when first used
  }
  private get tabService(): TabService {
    if (!this._tabService) {
      this._tabService = this.injector.get(TabService);
    }
    return this._tabService;
  }

  // Helper to load company name when needed
  private ensureCompanyName(): void {
    if (this.company_name === null) {
      const companyPDF = this.tabService.getCompanyPDFheaderfooter();
      this.company_name = companyPDF?.company_name || '';
    }
  }

  findRecord(findNo: ElementRef, model: any, page: string) {
    this.isReadOnly = false;
    findNo.nativeElement.focus();
    findNo.nativeElement.value = '';
    this.model = {
      items: [
        {
          id: '',
          item_no: '',
          quantity: '',
          unit_price: '',
          cog_distr_rule: '',
          discount: '',
          distr_rule: '',
          tax_code: '',
          total: '',
          uom_code: '',
          remarks: '',
        },
      ],
    };
  }

  addNewRecord(page: string, parentComponent?: any, findNo: any = '') {
    this.isReadOnly = true;
    this.model = {
      id: '',
      status: 'Open',
      indent_for: 'Purchase',
      purchase_type: 'Direct',
      item_no: '',
      branch_id: this.default_branch_id,
      preferedBy: { last_name: '', first_name: '' },
      owner: { last_name: '', first_name: '' },
      items: [
        {
          id: '',
          item_id: '',
          item_no: '',
          quantity: '',
          unit_price: '',
          cog_distr_rule: '',
          discount: '',
          distr_rule: '',
          tax_code: '',
          total: '',
          uom_code: '',
          remarks: '',
          base_type: '',
        },
      ],
      manhours_cost: [
        {
          id: '',
          employee_id: '',
          employee_name: '',
          manhours_spent: '',
          cost: '',
          total_cost: '',
          remarks: '',
        },
      ],
      activities: [
        {
          id: '',
          activity_id: '',
          activity_name: '',
          parameters: '',

          remarks: '',
        },
      ],
      job_details: [],
    };
    if (page == 'jobcard') {
      parentComponent.addInput('');
      parentComponent.addActivityInput('');
      parentComponent.addManHoursInput('');
    } else if (page == 'jobtransmittal') {
      this.model.consultant = {};
      this.model.job_code = '';
      this.model.client_name = '';
      this.model.main_contractor_name = '';
      this.model.estimate_no = '';
    } else if (page == 'jobcosting') {
      this.model.consultant = {};
      this.model.jts_no = '';
      this.model.customer_code = '';
      this.model.project_code = '';
      this.model.direct_cost = [
        {
          id: '',
          costcenter_id: '',
          costcenter_code: '',
          costcenter_name: '',
          unit: '',
          quantity: '',
          unit_price: '',
          total_cost: '',
          remarks: '',
        },
      ];
      this.model.indirect_cost = [
        {
          id: '',
          costcenter_id: '',
          costcenter_code: '',
          costcenter_name: '',
          unit: '',
          quantity: '',
          unit_price: '',
          total_cost: '',
          remarks: '',
        },
      ];
      // parentComponent.addInDirectInput('');
      // parentComponent.addDirectInput('');
    }
    this.getNextItem(page, findNo);
  }

  async previousRecord(findNo: ElementRef, page: string) {
    // let document_no = findNo.nativeElement.value;
    // document_no = parseInt(document_no) - 1;
    // this.onSearchDocumentNo(document_no, page);
    let response = await this.getNextDocumentNo(page, findNo);
    let documentNo =
      response?.previous_document_no || response?.last_document_no;
    this.onSearchDocumentNo(documentNo, page);
  }

  async nextRecord(findNo: ElementRef, page: string) {
    // let document_no = findNo.nativeElement.value;
    // document_no = parseInt(document_no) + 1;
    // this.onSearchDocumentNo(document_no, page);
    let response = await this.getNextDocumentNo(page, findNo);
    let documentNo = response?.next_document_no || response?.last_document_no;
    this.onSearchDocumentNo(documentNo, page);
  }

  async firstRecord(page: string, findNo: number = 1) {
    let response = await this.getNextDocumentNo(page, findNo);
    let documentNo = response?.first_document_no;
    this.onSearchDocumentNo(documentNo, page);

    // let document_no = 1;

    // this.onSearchDocumentNo(document_no, page);
  }

  async lastRecord(findNo: ElementRef, page: string) {
    let response = await this.getNextDocumentNo(page, findNo);
    let documentNo = response?.last_document_no;
    this.onSearchDocumentNo(documentNo, page);

    // this.apiService.get(page + '/getNextItem')
    //   .subscribe(
    //     data => {

    //       let document_no = data.data;
    //       document_no = parseInt(document_no) - 1;
    //       this.onSearchDocumentNo(document_no, page);

    //     });
  }

  printRecord1(printContent: ElementRef, page: string) {
    const printContents = printContent.nativeElement.innerHTML;
    const originalContents = document.body.innerHTML;
    document.body.innerHTML = printContents;
    window.print();
    document.body.innerHTML = originalContents;
    window.location.reload();
  }

  printRecord(printContent: ElementRef, page: string): void {
    //let printContents = document.getElementById('auditTable')?.innerHTML;
    const printContents = printContent.nativeElement.innerHTML;
    let popupWin = window.open('', '_blank', 'width=800,height=600');
    if (popupWin) {
      popupWin.document.open();
      popupWin.document.write(`
        <html>
          <head>
            <title>Print Preview</title>
            <link rel="stylesheet" href="styles.css">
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
                .invoice-container {
    font-family: Arial, sans-serif;
    width: 80%;
    margin: 0 auto;
    border: 1px solid #000;
    padding: 10px;
  }
  header {
    text-align: center;
    margin-bottom: 20px;
  }


  .company-info {
    width: 50%;
  }

  .doc-info {
    width: 50%;
    text-align: right;
  }

  .contact-info {
    border-bottom: 1px solid #000;
    padding-bottom: 10px;
    margin-bottom: 10px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
  }

  .table-bottom-highlight th, .table-bottom-highlight td {
    border-bottom: 2px solid rgb(146 200 240);
    padding: 8px;
    text-align: left;
  }

  th {
    background-color: #f2f2f2;
  }

  tfoot td {
    font-weight: bold;
  }

  .item-table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 10px;
}

.item-table th {
    border: 1px solid #000;
    padding: 8px;
    text-align: left;
}

.item-table tbody td {
    border-left: 1px solid #000;
    border-right: 1px solid #000;
    padding: 8px;
    text-align: left;
    vertical-align: top;
}


.item-table tbody tr:last-child td {
    border-bottom: 1px solid #000;
}



  .footer-info {
    border-bottom: 1px solid #000;
    padding-bottom: 10px;
    margin-bottom: 10px;
  }

  .signature {
    display: flex;
    justify-content: space-between;
    margin-top: 20px;
  }

  .signature p {
    margin: 0;
  }

  .sign-area {
    width: 100%;
    display: flex;
    justify-content: space-between;
    margin-top: 10px;
  }

              @media print {
                button {
                  display: none;
                }
              }
              .capitalize-first-letter::first-letter {
                text-transform: uppercase;
              }
            </style>

          </head>
          <body>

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

  // printRecord1(printContent: ElementRef, page: string): void {
  //   // Find the section to print
  //   const section = printContent.nativeElement;
  //   // const originalContents = document.body.innerHTML;
  //   // document.body.innerHTML = printContents;
  //   // const section = document.getElementById('printSection');
  //   // const imageUrl = this.imageUrl;  // Assuming imageUrl is already set in the component

  //   if (section) {
  //     // Remove the 'hide' class to show the section for printing
  //     //   section.classList.remove('hide');

  //     // Create a new window for printing
  //     const printWindow = window.open('', '', 'height=600,width=800');
  //     const printContents = section.outerHTML;

  //     // Clone the section and add the image dynamically
  //     const clonedSection = section.cloneNode(true) as HTMLElement;

  //     // Add content to the new print window
  //     printWindow.document.write('<html><head><title>Print Preview</title>');
  //     // printWindow.document.write(`<style>body { font-family: Arial, sans-serif;  }
  //     //    .report-table {
  //     //         width: 100%;
  //     //         border-collapse: collapse;
  //     //         margin-top: 20px;
  //     //         border:1px solid #000!important;
  //     //       }

  //     //       .report-table th,
  //     //       .report-table td {
  //     //         text-align: center;
  //     //         padding: 8px;
  //     //         border:1px solid #000!important;
  //     //       }
  //     //         .header-image {
  //     //       display: block;
  //     //       margin: 0 auto;
  //     //       width: 100%;
  //     //       max-width: 200px;
  //     //       height: auto;
  //     //     }

  //     //   </style>`); // Optional: Add custom styles
  //     printWindow.document.write('</head><body>');
  //     // Inject the image into the print window
  //     //    printWindow.document.write('<img src="' + imageUrl + '" alt="Header Image" class="header-image" />');
  //     // printWindow.document.write(clonedSection.outerHTML); // Include the cloned section

  //     printWindow.document.write(printContents); // Print the section content
  //     printWindow.document.write('</body></html>');

  //     // Wait for the window content to load, then trigger the print
  //     printWindow.document.close(); // Close the document stream
  //     printWindow.focus(); // Focus on the print window to ensure it shows up
  //     printWindow.print(); // Trigger the print dialog

  //     // After printing, add the 'hide' class back to the section
  //     section.classList.add('hide');

  //   }
  // }

  async duplicateRecord(page: string, model: any) {
    let response1 = await this.getNextDocumentNo(page, model?.id);
    let documentNo = response1?.next_new_document_no;
    const previousModel = { ...model };
    previousModel.id = '';
    if (page == 'materialreceipt' || page == 'purchasereceipt') {
      previousModel.receipt_no = documentNo;
    } else if (page == 'materialissue') {
      previousModel.issue_no = documentNo;
    } else if (page == 'materialtransferrequest') {
      previousModel.request_no = documentNo;
    } else if (page == 'materialtransfer') {
      previousModel.transfer_no = documentNo;
    } else if (page == 'purchaseenquiry' || page == 'salesenquiry') {
      previousModel.enquiry_no = documentNo;
    } else if (page == 'purchaseinvoice' || page == 'salesinvoice') {
      previousModel.invoice_no = documentNo;
    } else if (page == 'purchasequotation' || page == 'salesquotation') {
      previousModel.quotation_no = documentNo;
    } else if (page == 'purchaseorder' || page == 'salesorder') {
      previousModel.order_no = documentNo;
    } else if (page == 'purchasecredit' || page == 'salescredit') {
      previousModel.credit_no = documentNo;
    } else if (page == 'salesdelivery') {
      previousModel.delivery_no = documentNo;
    } else if (page == 'salesreturnrequest' || page == 'purchasereturn') {
      previousModel.return_no = documentNo;
    } else if (page == 'purchasecomparequote') {
      previousModel.comparequote_no = documentNo;
    } else if (page == 'purchaseindent') {
      previousModel.indent_no = documentNo;
    } else if (page == 'incomingpayments') {
      previousModel.incoming_no = documentNo;
    } else if (page == 'outgoingpayments') {
      previousModel.outgoing_no = documentNo;
    } else if (page == 'workorder') {
      previousModel.wo_no = documentNo;
    } else if (page == 'logsheet') {
      previousModel.logsheet_no = documentNo;
    } else if (page == 'jobcard') {
      previousModel.jobcard_no = documentNo;
    } else if (page == 'maintenancecarriedout') {
      previousModel.carriedout_no = documentNo;
    } else if (page == 'maintenanceplan') {
      previousModel.plan_no = documentNo;
    } else if (page == 'fueldistribution') {
      previousModel.fuel_distribute_no = documentNo;
    } else if (page == 'tankerfueltransfer') {
      previousModel.document_no = documentNo;
    } else if (page == 'jobtransmittal') {
      previousModel.jts_no = documentNo;
    } else if (page == 'jobcosting') {
      previousModel.jobcost_no = documentNo;
    }

    previousModel.status = 'Open';
    previousModel.vendor_id = '';
    previousModel.name = '';
    previousModel.vendor = { name: '', code: '' };
    previousModel.customer = { name: '', code: '' };
    previousModel.supplier = { name: '', code: '' };
    previousModel.supplier_id = '';
    previousModel.customer_id = '';
    previousModel.location_id = '';
    previousModel.contact_person_id = '';
    previousModel.vendor_ref_no = '';
    previousModel.freight = 0;
    // Ensure model.items exists before iterating
    if (previousModel.items && Array.isArray(previousModel.items)) {
      if (page == 'jobtransmittal') {
        previousModel.job_details.forEach((item) => {
          item.id = '';
          // item.quantity = 1; // Uncomment if you need to set the quantity to 1
        });
      } else if (page == 'jobcosting') {
        previousModel.direct_cost.forEach((item) => {
          item.id = '';
          // item.quantity = 1; // Uncomment if you need to set the quantity to 1
        });
        previousModel.indirect_cost.forEach((item) => {
          item.id = '';
          // item.quantity = 1; // Uncomment if you need to set the quantity to 1
        });
      } else {
        previousModel.items.forEach((item) => {
          item.base_type = '';
          item.base_id = '';
          item.base_line_id = '';
          item.id = '';
          // item.quantity = 1; // Uncomment if you need to set the quantity to 1
        });
      }
    } else {
      console.warn("Model does not have a valid 'items' array.");
    }
    this.model = previousModel;
    console.log(this.model);
    this.modelSubject.next(this.model);
  }

  async getNextDocumentNo(pageUrl: string, findNo: any): Promise<any> {
    return this.apiService
      .post(pageUrl + '/getFirstLastNextPrevDocumentNo', {
        document_id: findNo,
      })
      .toPromise()
      .then((data) => {
        return data.data;
      });
    // return this.apiService
    //   .get(pageUrl + '/getNextItem')
    //   .toPromise()
    //   .then((data) => {
    //     return data.data;
    //   });
  }

  addOneMonth(date: Date): string {
    const d = new Date(date);
    d.setMonth(d.getMonth() + 1);

    // Handle year increment if month addition crosses year boundary
    if (d.getMonth() !== (date.getMonth() + 1) % 12) {
      d.setDate(0);
    }

    return d.toISOString().slice(0, 10);
  }

  getNextItem(pageUrl: string, findNo: any) {
    //this.apiService.get(pageUrl + '/getNextItem')
    this.apiService
      .post(pageUrl + '/getFirstLastNextPrevDocumentNo', {
        document_id: findNo,
      })
      .subscribe((data) => {
        let response = data.data;
        let documentNo = response.next_new_document_no;
        let document_date = this.current_date.toISOString().slice(0, 10);
        console.log(pageUrl, '--', data.data);
        // let documentNo = data.data;
        if (pageUrl == 'materialreceipt' || pageUrl == 'purchasereceipt') {
          this.model.receipt_no = documentNo;
          this.model.receipt_date = document_date;
        } else if (pageUrl == 'materialissue') {
          this.model.issue_no = documentNo;
          this.model.issue_date = document_date;
        } else if (pageUrl == 'materialtransferrequest') {
          this.model.request_no = documentNo;
          this.model.request_date = document_date;
        } else if (pageUrl == 'materialtransfer') {
          this.model.transfer_no = documentNo;
          this.model.transfer_date = document_date;
        } else if (pageUrl == 'purchaseenquiry' || pageUrl == 'salesenquiry') {
          this.model.enquiry_no = documentNo;
          this.model.enquiry_date = document_date;
        } else if (pageUrl == 'purchaseinvoice' || pageUrl == 'salesinvoice') {
          this.model.invoice_no = documentNo;
          this.model.invoice_date = document_date;
        } else if (
          pageUrl == 'purchasequotation' ||
          pageUrl == 'salesquotation'
        ) {
          this.model.quotation_no = documentNo;
          this.model.quotation_date = document_date;
        } else if (pageUrl == 'purchaseorder' || pageUrl == 'salesorder') {
          this.model.order_no = documentNo;
          this.model.order_date = document_date;
        } else if (pageUrl == 'purchasecredit' || pageUrl == 'salescredit') {
          this.model.credit_no = documentNo;
          this.model.credit_date = document_date;
        } else if (pageUrl == 'salesdelivery') {
          this.model.delivery_no = documentNo;
          this.model.delivery_date = document_date;
        } else if (
          pageUrl == 'salesreturnrequest' ||
          pageUrl == 'purchasereturn'
        ) {
          this.model.return_no = documentNo;
          this.model.return_date = document_date;
        } else if (pageUrl == 'purchasecomparequote') {
          this.model.comparequote_no = documentNo;
          this.model.compare_date = document_date;
        } else if (pageUrl == 'purchaseindent') {
          this.model.indent_no = documentNo;
          this.model.indent_date = document_date;
        } else if (pageUrl == 'incomingpayments') {
          this.model.incoming_no = documentNo;
          this.model.posting_date = document_date;
          this.model.due_date = document_date;
        } else if (pageUrl == 'outgoingpayments') {
          this.model.outgoing_no = documentNo;
          this.model.posting_date = document_date;
          this.model.due_date = document_date;
        } else if (pageUrl == 'workorder') {
          this.model.wo_no = documentNo;
          this.model.document_date = document_date;
          this.model.due_date = document_date;
        } else if (pageUrl == 'logsheet') {
          this.model.logsheet_no = documentNo;
          this.model.document_date = document_date;
          // this.model.due_date = document_date;
        } else if (pageUrl == 'jobcard') {
          this.model.jobcard_no = documentNo;
          this.model.document_date = document_date;
          // this.model.due_date = document_date;
        } else if (pageUrl == 'maintenancecarriedout') {
          this.model.carriedout_no = documentNo;
          this.model.document_date = document_date;
          // this.model.due_date = document_date;
        } else if (pageUrl == 'maintenanceplan') {
          this.model.plan_no = documentNo;
          this.model.document_date = document_date;
          // this.model.due_date = document_date;
        } else if (pageUrl == 'fueldistribution') {
          this.model.fuel_distribute_no = documentNo;
          this.model.document_date = document_date;
          // this.model.due_date = document_date;
        } else if (pageUrl == 'tankerfueltransfer') {
          this.model.document_no = documentNo;
          this.model.document_date = document_date;
          // this.model.due_date = document_date;
        } else if (pageUrl == 'jobtransmittal') {
          this.model.jts_no = documentNo;
          this.model.document_date = document_date;
          // this.model.due_date = document_date;
        } else if (pageUrl == 'jobcosting') {
          this.model.jobcost_no = documentNo;
          this.model.document_date = document_date;
        }

        this.model.document_date = document_date;
        this.model.valid_until = this.addOneMonth(this.current_date);
        this.model.status = 'Open';
        this.model.items = [
          {
            id: '',
            item_id: '',
            item_no: '',
            quantity: '',
            unit_price: '',
            cog_distr_rule: '',
            discount: '',
            distr_rule: '',
            tax_code: '',
            total: '',
            uom_code: '',
            remarks: '',
            base_type: '',
          },
        ];
        this.modelSubject.next(this.model);
      });
  }

  excelRecord(modelData: any, page: string): void {
    console.log('modelData', modelData);

    const exportData = [modelData];
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);
    const workbook: XLSX.WorkBook = {
      Sheets: { data: worksheet },
      SheetNames: ['data'],
    };
    const excelBuffer: any = XLSX.write(workbook, {
      bookType: 'xlsx',
      type: 'array',
    });
    const data: Blob = new Blob([excelBuffer], {
      type: 'application/octet-stream',
    });
    FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  }

  ////////////PURCHASE ORDER/////////////
  async excelRecordPurchaseOrder(modelData: any, page: string): Promise<void> {
    console.log('purchaseOrderModelData', modelData);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Purchase Order');

    // Styles
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16, color: { argb: 'FF000000' } },
      alignment: { horizontal: 'center' as const },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'f2f2f2' },
      },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      alignment: { horizontal: 'left' as const },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      font: { color: { argb: 'FF000000' } },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
      alignment: {
        horizontal: 'left' as const,
        vertical: 'middle' as const,
      },
    };

    const numberCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: {
        horizontal: 'right' as const,
        vertical: 'middle' as const,
      },
      numFmt: '#,##0.00',
    };

    // Helper function to get contact person name
    const getContactPersonName = () => {
      if (modelData.vendor?.contactPersons?.length > 0) {
        return modelData.vendor.contactPersons[0].name || '';
      }
      return '';
    };

    // 1. Main Title
    const titleRow = worksheet.addRow(['PURCHASE ORDER']);
    titleRow.height = 25;
    worksheet.mergeCells('A1:K1');
    titleRow.getCell(1).style = titleStyle;

    // 2. Header Information
    const headerTitleRow = worksheet.addRow([
      'Order Information',
      '',
      '',
      '',
      '',
      '',
    ]);
    headerTitleRow.height = 20;
    worksheet.mergeCells(`A${headerTitleRow.number}:L${headerTitleRow.number}`);
    headerTitleRow.getCell(1).style = sectionTitleStyle;

    // Header Data
    const headerData = [
      ['Location', ''],

      ['Order No', modelData.order_no || ''],
      ['Supplier Code', modelData.vendor?.code || ''],
      ['Status', modelData.status || ''],
      ['Supplier Name', modelData.vendor?.name || ''],
      [
        'Document Date',
        modelData.order_date
          ? new Date(modelData.order_date).toLocaleDateString()
          : '',
      ],
      ['Contact Person', getContactPersonName()],
      [
        'Valid Until',
        modelData.valid_until
          ? new Date(modelData.valid_until).toLocaleDateString()
          : '',
      ],
      ['Supplier Ref No.', modelData.vendor_ref_no || ''],
      ['Payment Terms', modelData.payment_term_name || ''],
      ['Purchase Type', modelData.purchase_type || ''],
      [
        'Posting Date',
        modelData.posting_date
          ? new Date(modelData.posting_date).toLocaleDateString()
          : '',
      ],
      [
        'Due Date',
        modelData.due_date
          ? new Date(modelData.due_date).toLocaleDateString()
          : '',
      ],
      ['Currency Type', modelData.currency_type || ''],
      ['Project Code', modelData.bp_project?.code || ''],
      ['Currency / Rate', modelData.currency?.name || ''],
      ['Exchange Rate', ''],
      ['Project Name', modelData.bp_project?.name || ''],
      ['Comments', modelData.remarks || ''],
      ['Branch', modelData.branch_name || ''],
      ['MRS Ref', modelData.mrs_no || ''],
      ['Destination', modelData.destination || ''],
      [
        'MRS Date',
        modelData.mrs_date
          ? new Date(modelData.mrs_date).toLocaleDateString()
          : '',
      ],
      [
        'Delivery Date',
        modelData.delivery_date
          ? new Date(modelData.delivery_date).toLocaleDateString()
          : '',
      ],
      ['Other Reference', modelData.other_reference || ''],
    ];

    // Add header data in two columns
    headerData.forEach(([label, value], index) => {
      const rowNum = 3 + Math.floor(index / 2);
      const colNum = index % 2 === 0 ? 1 : 6;

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).value =
        label;
      worksheet.getCell(
        `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
      ).value = value;

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).style =
        { ...cellStyle, font: { bold: true } };

      if (label === 'Comments') {
        worksheet.getCell(
          `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
        ).style = {
          ...cellStyle,
          alignment: { wrapText: true, vertical: 'top' },
        };
      } else {
        worksheet.getCell(
          `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
        ).style = cellStyle;
      }
    });

    // 3. Items Section
    worksheet.addRow([]);

    const itemsTitleRow = worksheet.addRow(['Items']);
    itemsTitleRow.height = 20;
    // Merge cells for all item columns (20 columns)
    worksheet.mergeCells(`A${itemsTitleRow.number}:T${itemsTitleRow.number}`);
    itemsTitleRow.getCell(1).style = sectionTitleStyle;

    const itemsHeader = worksheet.addRow([
      'Item No.',
      'Name',
      'Quantity',
      'UoM Code',
      'Unit Price',
      'Revision Rate(OMR)',
      'Price Before Discount',
      'Discount %',
      'Discount',
      'Total (LC)',
      'Tax Code',
      'Tax Value',
      'Department',
      'Employee',
      'Site',
      'Cost Center Code',
      'Cost Center Name',
      'Warehouse',
      'Remarks',
      'Line Status',
      'Open Qty',
    ]);

    itemsHeader.eachCell((cell) => {
      cell.style = headerStyle;
    });

    // Items Data
    const validItems = modelData.items?.filter((item: any) => item.item_id);

    validItems?.forEach((item: any, index: number) => {
      const row = worksheet.addRow([
        // 1. Item No.
        item.item_no || '',
        // 2. Name
        item.item_name || '',
        // 3. Quantity
        item.quantity || '',
        // 4. UoM Code
        item.uom_name || item.uom_code || '',
        // 5. Unit Price
        item.unit_price || '',
        // 6. Revision Rate(OMR)
        item.revision_rate || '',
        // 7. Price Before Discount
        item.sub_total || '',
        // 8. Discount %
        item.discount_percent || '',
        // 9. Discount
        item.discount || '',
        // 10. Total (LC)
        item.total || '',
        // 11. Tax Code
        item.tax_name || '',
        // 12. Tax Value
        item.tax_amount || '',
        // 13. Department
        modelData.buyer?.department_id
          ? `Dept ${modelData.buyer.department_id}`
          : '',
        // 14. Employee
        modelData.buyer?.name || '',
        // 15. Site
        modelData.bp_project?.name || '',
        // 16. Cost Center Code
        item.cost_center_code || '',
        // 17. Cost Center Name
        item.cost_center_name || '',
        // 18. Warehouse
        item.warehouse_name || '',
        // 19. Remarks
        item.remarks || '',
        // 20. Line Status
        item.status === 1 ? 'Active' : 'Inactive',
        // 21. Open Qty
        item.remaining_qty || item.quantity || '',
      ]);

      row.eachCell((cell) => {
        cell.style = { ...cellStyle };
      });

      // Format number columns
      [3, 5, 6, 7, 8, 9, 10, 12].forEach((colNum) => {
        const cell = row.getCell(colNum);
        const cellValue = cell.value;

        if (cellValue !== null && cellValue !== undefined && cellValue !== '') {
          const numValue = Number(cellValue);
          if (!isNaN(numValue)) {
            cell.numFmt = '#,##0.00';
            cell.style = {
              ...cellStyle,
              alignment: {
                horizontal: 'right' as const,
                vertical: 'middle' as const,
              },
            };
          }
        }
      });
    });

    // 4. Summary
    worksheet.addRow([]);

    const summaryTitleRow = worksheet.addRow(['Summary']);
    summaryTitleRow.height = 20;
    worksheet.mergeCells(
      `A${summaryTitleRow.number}:T${summaryTitleRow.number}`,
    );
    summaryTitleRow.getCell(1).style = sectionTitleStyle;

    const summaryData = [
      ['Remarks', modelData.remarks || ''],
      ['Total Before Discount', modelData.sub_total || ''],
      ['Discount %', modelData.discount_percent || ''],
      ['Discount', modelData.discount || ''],
      ['Tax', modelData.tax || ''],
      ['Round Off', modelData.round_off || ''],
      ['Total', modelData.total || ''],
      ['Total Items', validItems?.length || 0],
      [
        'Total Quantity',
        validItems?.reduce(
          (sum: number, item: any) => sum + (Number(item.quantity) || 0),
          0,
        ) || 0,
      ],
    ];

    const validItemsLength = validItems?.length || 0;
    const startRow = itemsTitleRow.number + 3 + validItemsLength + 2;

    // Add summary data
    summaryData.forEach(([label, value], index) => {
      const rowNum = startRow + index;

      if (label === 'Remarks') {
        // Remarks row - span across multiple columns
        worksheet.getCell(`A${rowNum}`).value = label;
        worksheet.getCell(`A${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };

        worksheet.getCell(`B${rowNum}`).value = value;
        worksheet.mergeCells(`B${rowNum}:G${rowNum}`);

        worksheet.getCell(`B${rowNum}`).style = {
          ...cellStyle,
          alignment: { wrapText: true, vertical: 'top' },
        };
      } else {
        // Other summary rows
        worksheet.getCell(`A${rowNum}`).value = label;
        worksheet.getCell(`B${rowNum}`).value = value;

        worksheet.getCell(`A${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };

        // Format number cells
        const cell = worksheet.getCell(`B${rowNum}`);
        const cellValue = cell.value;
        if (cellValue !== null && cellValue !== undefined && cellValue !== '') {
          const numValue = Number(cellValue);
          if (!isNaN(numValue)) {
            cell.numFmt = '#,##0.00';
            cell.style = {
              ...cellStyle,
              alignment: {
                horizontal: 'left' as const,
                vertical: 'middle' as const,
              },
            };
          } else {
            cell.style = cellStyle;
          }
        } else {
          cell.style = cellStyle;
        }

        // Highlight the "Total" row
        if (label === 'Total') {
          worksheet.getCell(`A${rowNum}`).style = {
            ...cellStyle,
            font: { bold: true, color: { argb: 'FFFFFFFF' } },
            fill: {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FF0070C0' },
            },
          };
          worksheet.getCell(`B${rowNum}`).style = {
            ...cellStyle,
            font: { bold: true, color: { argb: 'FFFFFFFF' } },
            fill: {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FF0070C0' },
            },
            numFmt: '#,##0.00',
            alignment: { horizontal: 'left' as const },
          };
        }
      }
    });

    const columnWidths = [
      { width: 12 }, // Item No.
      { width: 25 }, // Name
      { width: 10 }, // Quantity
      { width: 10 }, // UoM Code
      { width: 12 }, // Unit Price
      { width: 15 }, // Revision Rate(OMR)
      { width: 20 }, // Price Before Discount
      { width: 12 }, // Discount %
      { width: 12 }, // Discount
      { width: 12 }, // Total (LC)
      { width: 12 }, // Tax Code
      { width: 12 }, // Tax Value
      { width: 15 }, // Department
      { width: 20 }, // Employee
      { width: 15 }, // Site
      { width: 15 }, // Cost Center Code
      { width: 20 }, // Cost Center Name
      { width: 20 }, // Warehouse
      { width: 25 }, // Remarks
      { width: 12 }, // Line Status
      { width: 10 }, // Open Qty
    ];

    worksheet.columns = columnWidths;

    // Adjust width for header info columns
    worksheet.getColumn(1).width = 15;
    worksheet.getColumn(2).width = 20;
    worksheet.getColumn(6).width = 15;
    worksheet.getColumn(7).width = 25;

    // Auto-fit rows for better visibility
    worksheet.eachRow((row, rowNumber) => {
      row.eachCell((cell) => {
        if (
          cell.value &&
          typeof cell.value === 'string' &&
          cell.value.length > 50
        ) {
          cell.alignment = { wrapText: true };
        }
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const data = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  }

  private numberToWords(num: number): string {
    const units = [
      '',
      'One',
      'Two',
      'Three',
      'Four',
      'Five',
      'Six',
      'Seven',
      'Eight',
      'Nine',
    ];
    const teens = [
      'Ten',
      'Eleven',
      'Twelve',
      'Thirteen',
      'Fourteen',
      'Fifteen',
      'Sixteen',
      'Seventeen',
      'Eighteen',
      'Nineteen',
    ];
    const tens = [
      '',
      'Ten',
      'Twenty',
      'Thirty',
      'Forty',
      'Fifty',
      'Sixty',
      'Seventy',
      'Eighty',
      'Ninety',
    ];

    if (num === 0) return 'Zero';

    let words = '';

    if (num >= 1000) {
      words += this.numberToWords(Math.floor(num / 1000)) + ' Thousand ';
      num %= 1000;
    }

    if (num >= 100) {
      words += units[Math.floor(num / 100)] + ' Hundred ';
      num %= 100;
    }

    if (num >= 20) {
      words += tens[Math.floor(num / 10)] + ' ';
      num %= 10;
    } else if (num >= 10) {
      words += teens[num - 10] + ' ';
      num = 0;
    }

    if (num > 0) {
      words += units[num] + ' ';
    }

    return words.trim();
  }

  ////////////PURCHASE INDENT/////////////
  async excelRecordPurchaseIndent(modelData: any, page: string): Promise<void> {
    console.log('purchaseIndentModelData', modelData);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Purchase Indent');

    // Styles
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16, color: { argb: 'FF000000' } },
      alignment: { horizontal: 'center' as const },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'f2f2f2' },
      },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      alignment: { horizontal: 'left' as const },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      font: { color: { argb: 'FF000000' } },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
      alignment: {
        horizontal: 'left' as const,
        vertical: 'middle' as const,
      },
    };

    const numberCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: {
        horizontal: 'right' as const,
        vertical: 'middle' as const,
      },
      numFmt: '#,##0.00',
    };

    // Helper function to format number cells safely
    const formatNumberCell = (
      cell: ExcelJS.Cell,
      style: Partial<ExcelJS.Style>,
    ) => {
      if (
        cell.value === null ||
        cell.value === undefined ||
        cell.value === ''
      ) {
        cell.style = cellStyle;
        return;
      }

      const num = Number(cell.value);
      if (!isNaN(num)) {
        cell.numFmt = '#,##0.00';
        cell.style = style;
      } else {
        cell.style = cellStyle;
      }
    };

    // 1. Main Title
    const titleRow = worksheet.addRow(['PURCHASE INDENT']);
    titleRow.height = 25;
    worksheet.mergeCells('A1:K1');
    titleRow.getCell(1).style = titleStyle;

    // 2. Header Information
    const headerTitleRow = worksheet.addRow([
      'Indent Information',
      '',
      '',
      '',
      '',
      '',
    ]);
    headerTitleRow.height = 20;
    worksheet.mergeCells(`A${headerTitleRow.number}:L${headerTitleRow.number}`);
    headerTitleRow.getCell(1).style = sectionTitleStyle;

    // Header Data - Organized in two columns
    const headerData = [
      ['Location', modelData.warehouse_name || ''],
      ['Indent No', modelData.indent_no || ''],
      ['Supplier Code', modelData.supplier?.code || ''],
      ['Status', modelData.status || ''],
      ['Supplier Name', modelData.supplier?.name || ''],
      [
        'Document Date',
        modelData.document_date
          ? new Date(modelData.document_date).toLocaleDateString()
          : '',
      ],
      ['Indent For', modelData.indent_for || ''],
      [
        'Department',
        modelData.department_id ? ` ${modelData.department_id}` : '',
      ],
      ['Payment Terms', modelData.payment_term_name || ''],
      ['Purchase Type', modelData.purchase_type || ''],
      ['Project Code', modelData.bp_project?.code || ''],
      ['Project Name', modelData.bp_project?.name || ''],
      ['Branch', modelData.branch_name || ''],
      ['Comments', modelData.remarks || ''],
      [
        'Posting Date',
        modelData.posting_date
          ? new Date(modelData.posting_date).toLocaleDateString()
          : '',
      ],
      [
        'Due Date',
        modelData.due_date
          ? new Date(modelData.due_date).toLocaleDateString()
          : '',
      ],
      ['MRS Ref', modelData.mrs_no || ''],
      [
        'MRS Date',
        modelData.mrs_date
          ? new Date(modelData.mrs_date).toLocaleDateString()
          : '',
      ],
    ];

    // Add header data in two columns
    headerData.forEach(([label, value], index) => {
      const rowNum = 3 + Math.floor(index / 2);
      const colNum = index % 2 === 0 ? 1 : 6; // Column A and Column F

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).value =
        label;
      worksheet.getCell(
        `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
      ).value = value;

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).style =
        { ...cellStyle, font: { bold: true } };

      // For Comments field, allow text wrapping
      if (label === 'Comments') {
        worksheet.getCell(
          `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
        ).style = {
          ...cellStyle,
          alignment: { wrapText: true, vertical: 'top' },
        };
      } else {
        worksheet.getCell(
          `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
        ).style = cellStyle;
      }
    });

    // 3. Items Section
    worksheet.addRow([]);

    const itemsTitleRow = worksheet.addRow(['Items']);
    itemsTitleRow.height = 20;
    // Merge cells for all item columns (12 columns)
    worksheet.mergeCells(`A${itemsTitleRow.number}:L${itemsTitleRow.number}`);
    itemsTitleRow.getCell(1).style = sectionTitleStyle;

    const itemsHeader = worksheet.addRow([
      'Item No.',
      'Name',
      'Quantity',
      'UOM Code',
      'Required Date',
      'Commitment Date',
      'RFQ',
      'Purchase Order',
      'Warehouse',
      'Cost Center Code',
      'Cost Center Name',
      'Remarks',
    ]);

    itemsHeader.eachCell((cell) => {
      cell.style = headerStyle;
    });

    // Items Data
    const validItems = modelData.items?.filter((item: any) => item.item_id);

    validItems?.forEach((item: any, index: number) => {
      const row = worksheet.addRow([
        // 1. Item No.
        item.item_no || '',
        // 2. Name
        item.item_name || '',
        // 3. Quantity
        item.quantity || '',
        // 4. UOM Code
        item.uom_name || item.uom_code || '',
        // 5. Required Date
        item.required_date
          ? new Date(item.required_date).toLocaleDateString()
          : '',
        // 6. Commitment Date
        item.commitment_date
          ? new Date(item.commitment_date).toLocaleDateString()
          : '',
        // 7. RFQ - Convert boolean to Yes/No
        item.rfq ? 'Yes' : 'No',
        // 8. Purchase Order
        item.purchase_order || '',
        // 9. Warehouse
        item.warehouse_name || '',
        // 10. Cost Center Code
        item.cost_center_code || '',
        // 11. Cost Center Name
        item.cost_center_name || '',
        // 12. Remarks
        item.remarks || '',
      ]);

      // Apply cellStyle to ALL cells first
      row.eachCell((cell) => {
        cell.style = { ...cellStyle };
      });

      [3].forEach((colNum) => {
        const cell = row.getCell(colNum);
        const cellValue = cell.value;

        if (cellValue !== null && cellValue !== undefined && cellValue !== '') {
          const numValue = Number(cellValue);
          if (!isNaN(numValue)) {
            cell.numFmt = '#,##0.00';
            cell.style = {
              ...cellStyle,
              alignment: {
                horizontal: 'right' as const,
                vertical: 'middle' as const,
              },
            };
          }
        }
      });
    });
    // 4. Summary Section with Remarks
    worksheet.addRow([]);

    const summaryTitleRow = worksheet.addRow(['Summary']);
    summaryTitleRow.height = 20;
    worksheet.mergeCells(
      `A${summaryTitleRow.number}:L${summaryTitleRow.number}`,
    );
    summaryTitleRow.getCell(1).style = sectionTitleStyle;

    // Summary data including Remarks
    const summaryData = [
      ['Remarks', modelData.remarks || ''],
      ['Total Items', validItems?.length || 0],
      [
        'Total Quantity',
        validItems?.reduce(
          (sum: number, item: any) => sum + (Number(item.quantity) || 0),
          0,
        ) || 0,
      ],
    ];

    const validItemsLength = validItems?.length || 0;
    const startRow = itemsTitleRow.number + 3 + validItemsLength + 2;

    // Add summary data
    summaryData.forEach(([label, value], index) => {
      const rowNum = startRow + index;

      if (label === 'Remarks') {
        // Remarks row - span across multiple columns
        worksheet.getCell(`A${rowNum}`).value = label;
        worksheet.getCell(`A${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };

        worksheet.getCell(`B${rowNum}`).value = value;
        worksheet.mergeCells(`B${rowNum}:L${rowNum}`);

        worksheet.getCell(`B${rowNum}`).style = {
          ...cellStyle,
          alignment: { wrapText: true, vertical: 'top' },
        };
      } else {
        worksheet.getCell(`A${rowNum}`).value = label;
        worksheet.getCell(`B${rowNum}`).value = value;

        worksheet.getCell(`A${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };

        if (label === 'Total Quantity') {
          const cell = worksheet.getCell(`B${rowNum}`);
          const cellValue = cell.value;
          if (
            cellValue !== null &&
            cellValue !== undefined &&
            cellValue !== ''
          ) {
            const numValue = Number(cellValue);
            if (!isNaN(numValue)) {
              cell.numFmt = '#,##0.00';
              cell.style = {
                ...cellStyle,
                alignment: {
                  horizontal: 'left' as const,
                  vertical: 'middle' as const,
                },
              };
            }
          }
        } else {
          worksheet.getCell(`B${rowNum}`).style = cellStyle;
        }
      }
    });

    const columnWidths = [
      { width: 12 }, // Item No.
      { width: 25 }, // Name
      { width: 10 }, // Quantity
      { width: 10 }, // UOM Code
      { width: 15 }, // Required Date
      { width: 15 }, // Commitment Date
      { width: 10 }, // RFQ
      { width: 15 }, // Purchase Order
      { width: 20 }, // Warehouse
      { width: 15 }, // Cost Center Code
      { width: 20 }, // Cost Center Name
      { width: 25 }, // Remarks
    ];

    worksheet.columns = columnWidths;

    worksheet.getColumn(1).width = 15;
    worksheet.getColumn(2).width = 20;
    worksheet.getColumn(6).width = 15;
    worksheet.getColumn(7).width = 25;

    worksheet.eachRow((row, rowNumber) => {
      row.eachCell((cell) => {
        if (
          cell.value &&
          typeof cell.value === 'string' &&
          cell.value.length > 50
        ) {
          cell.alignment = { wrapText: true };
        }
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const data = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  }
  ////////////PURCHASE CREDIT MEMO/////////////
  async excelRecordPurchaseCreditMemo(
    modelData: any,
    page: string,
  ): Promise<void> {
    console.log('purchaseCreditModelData', modelData);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Purchase Credit Memo');

    // Styles
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16, color: { argb: 'FF000000' } },
      alignment: { horizontal: 'center' as const },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'f2f2f2' },
      },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      alignment: { horizontal: 'left' as const },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      font: { color: { argb: 'FF000000' } },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
      alignment: {
        horizontal: 'left' as const,
        vertical: 'middle' as const,
      },
    };

    const numberCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: {
        horizontal: 'right' as const,
        vertical: 'middle' as const,
      },
      numFmt: '#,##0.00',
    };

    // Helper function to format number cells safely
    const formatNumberCell = (
      cell: ExcelJS.Cell,
      style: Partial<ExcelJS.Style>,
    ) => {
      if (
        cell.value === null ||
        cell.value === undefined ||
        cell.value === ''
      ) {
        cell.style = cellStyle;
        return;
      }

      const num = Number(cell.value);
      if (!isNaN(num)) {
        cell.numFmt = '#,##0.00';
        cell.style = style;
      } else {
        cell.style = cellStyle;
      }
    };

    // Helper function to format date
    const formatDate = (dateString: string | null | undefined): string => {
      if (!dateString) return '';
      try {
        return new Date(dateString).toLocaleDateString();
      } catch (e) {
        return dateString;
      }
    };

    // 1. Main Title
    const titleRow = worksheet.addRow(['PURCHASE CREDIT MEMO']);
    titleRow.height = 25;
    worksheet.mergeCells('A1:T1');
    titleRow.getCell(1).style = titleStyle;

    // 2. Header Information
    const headerTitleRow = worksheet.addRow([
      'Credit Memo Information',
      '',
      '',
      '',
      '',
      '',
    ]);
    headerTitleRow.height = 20;
    worksheet.mergeCells(`A${headerTitleRow.number}:T${headerTitleRow.number}`);
    headerTitleRow.getCell(1).style = sectionTitleStyle;

    // Extract data from model
    const creditData = modelData.data || modelData;

    // Header Data - Organized in two columns
    const headerData = [
      ['Location', creditData.location_id || ''],
      ['Credit No', creditData.credit_no || ''],
      ['Supplier Code', creditData.vendor?.code || ''],
      ['Status', creditData.status || ''],
      ['Name', creditData.name || creditData.vendor?.name || ''],
      ['Document Date', formatDate(creditData.credit_date)],
      ['Contact Person', creditData.vendor?.contactPersons?.[0]?.name || ''],
      ['Posting Date', formatDate(creditData.posting_date)],
      ['Due Date', formatDate(creditData.due_date)],
      ['Supplier Ref No.', creditData.vendor_ref_no || ''],
      ['Transaction Type', creditData.transaction_type || ''],
      ['Payment Terms', creditData.payment_term_name || ''],
      [
        'Project',
        creditData.bp_project_id ? ` ${creditData.bp_project_id}` : '',
      ],
      ['Comments', creditData.narration || ''],
      ['Branch', creditData.branch_name || ''],
      ['Currency Type', creditData.currency_type || ''],
      [
        'Currency / Rate',
        creditData.currency_id ? ` ${creditData.currency_id}` : '',
      ],
      ['Exchange Rate', ''],
      ['Bill/Do No', creditData.bill_no || ''],
      ['Bill/Do Date', formatDate(creditData.bill_date)],
      ['Reason', creditData.remarks || ''],
    ];

    // Add header data in two columns
    headerData.forEach(([label, value], index) => {
      const rowNum = 3 + Math.floor(index / 2);
      const colNum = index % 2 === 0 ? 1 : 11; // Column A and Column K

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).value =
        label;
      worksheet.getCell(
        `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
      ).value = value;

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).style =
        { ...cellStyle, font: { bold: true } };

      // For Comments and Reason fields, allow text wrapping
      if (label === 'Comments' || label === 'Reason') {
        worksheet.getCell(
          `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
        ).style = {
          ...cellStyle,
          alignment: { wrapText: true, vertical: 'top' },
        };
      } else {
        worksheet.getCell(
          `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
        ).style = cellStyle;
      }
    });

    // 3. Items Section
    worksheet.addRow([]);

    const itemsTitleRow = worksheet.addRow(['Items']);
    itemsTitleRow.height = 20;

    worksheet.mergeCells(`A${itemsTitleRow.number}:T${itemsTitleRow.number}`);
    itemsTitleRow.getCell(1).style = sectionTitleStyle;

    const itemsHeader = worksheet.addRow([
      'Item No.',
      'Name',
      'Quantity',
      'UoM Code',
      'Unit Price',
      'Price Before Discount',
      'Discount %',
      'Discount',
      'Total (LC)',
      'Tax Code',
      'Tax Value',
      'Warehouse',
      'Department',
      'Employee',
      'Site',
      'Cost Center',
      'G/L Account',
      'Remarks',
      'Line Status',
      'Open Qty',
    ]);

    itemsHeader.eachCell((cell) => {
      cell.style = headerStyle;
    });

    // Items Data
    const validItems = creditData.items?.filter((item: any) => item.item_id);

    validItems?.forEach((item: any, index: number) => {
      const row = worksheet.addRow([
        // 1. Item No.
        item.item_no || '',
        // 2. Name
        item.item_name || '',
        // 3. Quantity
        item.quantity || '',
        // 4. UoM Code
        item.uom_code || '',
        // 5. Unit Price
        item.unit_price || '',
        // 6. Price Before Discount
        item.sub_total || '',
        // 7. Discount %
        item.discount_percent || '',
        // 8. Discount
        item.discount || '',
        // 9. Total (LC)
        item.total_after_discount || item.total || '',
        // 10. Tax Code
        item.tax_code || '',
        // 11. Tax Value
        item.tax_amount || '',
        // 12. Warehouse
        item.warehouse_name || '',
        // 13. Department
        item.cost_head_1_type || '',
        // 14. Employee
        creditData.sales_emp_id ? ` ${creditData.sales_emp_id}` : '',
        // 15. Site (using location)
        creditData.location_id || '',
        // 16. Cost Center
        item.cost_center_id ? `${item.cost_center_id}` : '',
        // 17. G/L Account (inventory account)
        item.inventory_account_id ? `${item.inventory_account_id}` : '',
        // 18. Remarks
        item.remarks || '',
        // 19. Line Status
        item.status === 1 ? 'Active' : 'Inactive',
        // 20. Open Qty
        item.remaining_qty || '',
      ]);

      // Apply cellStyle to ALL cells first
      row.eachCell((cell) => {
        cell.style = { ...cellStyle };
      });

      [3, 5, 6, 7, 8, 9, 11, 20].forEach((colNum) => {
        const cell = row.getCell(colNum);
        const cellValue = cell.value;

        if (cellValue !== null && cellValue !== undefined && cellValue !== '') {
          const numValue = Number(cellValue);
          if (!isNaN(numValue)) {
            cell.numFmt = '#,##0.00';
            cell.style = {
              ...cellStyle,
              alignment: {
                horizontal: 'right' as const,
                vertical: 'middle' as const,
              },
            };
          }
        }
      });
    });

    // 4. Summary Section
    worksheet.addRow([]);

    const summaryTitleRow = worksheet.addRow(['Summary']);
    summaryTitleRow.height = 20;
    worksheet.mergeCells(
      `A${summaryTitleRow.number}:T${summaryTitleRow.number}`,
    );
    summaryTitleRow.getCell(1).style = sectionTitleStyle;

    // Summary data
    const summaryData = [
      ['Sub Total', creditData.sub_total || 0],
      ['Discount %', creditData.discount_percent || 0],
      ['Discount', creditData.discount || 0],
      ['Tax', creditData.tax || 0],
      ['Freight', creditData.freight || 0],
      ['Round Off', creditData.round_off || 0],
      ['Total', creditData.total || 0],
      ['Applied Amount', creditData.applied_amount || 0],
      ['Paid Amount', creditData.paid_amount || 0],
      ['Balance Amount', creditData.balance_amount || 0],
      ['Gross Amount', creditData.gross_amount || 0],
    ];

    const validItemsLength = validItems?.length || 0;
    const startRow = itemsTitleRow.number + 3 + validItemsLength + 2;

    // Add summary data
    summaryData.forEach(([label, value], index) => {
      const rowNum = startRow + index;

      worksheet.getCell(`A${rowNum}`).value = label;
      worksheet.getCell(`B${rowNum}`).value = value;

      worksheet.getCell(`A${rowNum}`).style = {
        ...cellStyle,
        font: { bold: true },
      };

      const cell = worksheet.getCell(`B${rowNum}`);
      const cellValue = cell.value;
      if (cellValue !== null && cellValue !== undefined && cellValue !== '') {
        const numValue = Number(cellValue);
        if (!isNaN(numValue)) {
          cell.numFmt = '#,##0.00';
          cell.style = {
            ...cellStyle,
            alignment: {
              horizontal: 'right' as const,
              vertical: 'middle' as const,
            },
          };
        }
      }
    });

    // 5. Additional Remarks
    if (
      creditData.remarks &&
      creditData.remarks !== (creditData.narration || '')
    ) {
      const remarksRowNum = startRow + summaryData.length + 1;

      worksheet.getCell(`A${remarksRowNum}`).value = 'Additional Remarks';
      worksheet.getCell(`A${remarksRowNum}`).style = {
        ...cellStyle,
        font: { bold: true },
      };

      worksheet.getCell(`B${remarksRowNum}`).value = creditData.remarks;
      worksheet.mergeCells(`B${remarksRowNum}:G${remarksRowNum}`);
      worksheet.getCell(`B${remarksRowNum}`).style = {
        ...cellStyle,
        alignment: { wrapText: true, vertical: 'top' },
      };
    }

    const columnWidths = [
      12, // Item No.
      25, // Name
      10, // Quantity
      10, // UoM Code
      12, // Unit Price
      18, // Price Before Discount
      10, // Discount %
      12, // Discount
      12, // Total (LC)
      10, // Tax Code
      12, // Tax Value
      15, // Warehouse
      12, // Department
      15, // Employee
      10, // Site
      15, // Cost Center
      12, // G/L Account
      20, // Remarks
      12, // Line Status
      10, // Open Qty
    ];

    columnWidths.forEach((width, index) => {
      worksheet.getColumn(index + 1).width = width;
    });

    worksheet.getColumn(2).width = 30; // Name
    worksheet.getColumn(12).width = 20; // Warehouse
    worksheet.getColumn(16).width = 20; // Cost Center
    worksheet.getColumn(18).width = 25; // Remarks

    worksheet.eachRow((row, rowNumber) => {
      row.eachCell((cell) => {
        if (
          cell.value &&
          typeof cell.value === 'string' &&
          cell.value.length > 50
        ) {
          cell.alignment = { wrapText: true, vertical: 'top' };
        }
      });
    });

    // Generate and save Excel file
    const buffer = await workbook.xlsx.writeBuffer();
    const data = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  }
  ////////////PURCHASE QUOTATION/////////////
  async excelRecordPurchaseQuotation(
    modelData: any,
    page: string,
  ): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Purchase Quotation');

    // Styles
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16, color: { argb: 'FF000000' } },
      alignment: { horizontal: 'center' as const },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'f2f2f2' },
      },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      alignment: { horizontal: 'left' as const },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      font: { color: { argb: 'FF000000' } },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
      alignment: {
        horizontal: 'left' as const,
        vertical: 'middle' as const,
      },
    };

    const numberCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: {
        horizontal: 'right' as const,
        vertical: 'middle' as const,
      },
      numFmt: '#,##0.00',
    };

    // 1. Main Title
    const titleRow = worksheet.addRow(['PURCHASE QUOTATION']);
    titleRow.height = 25;
    worksheet.mergeCells('A1:K1');
    titleRow.getCell(1).style = titleStyle;

    // 2. Header Information
    const headerTitleRow = worksheet.addRow([
      'Quotation Information',
      '',
      '',
      '',
      '',
      '',
    ]);
    headerTitleRow.height = 20;
    worksheet.mergeCells(`A${headerTitleRow.number}:L${headerTitleRow.number}`);
    headerTitleRow.getCell(1).style = sectionTitleStyle;

    const getContactPersonName = () => {
      if (modelData.vendor?.contactPersons?.length > 0) {
        return modelData.vendor.contactPersons[0].name || '';
      }
      return '';
    };

    // Header Data
    const headerData = [
      ['Location', ''],
      ['Quotation No', modelData.quotation_no || ''],
      ['Supplier Code', modelData.vendor?.code || ''],
      ['Status', modelData.status || ''],
      ['Supplier Name', modelData.vendor?.name || ''],
      [
        'Document Date',
        modelData.document_date
          ? new Date(modelData.document_date).toLocaleDateString()
          : '',
      ],
      ['Purchase Type', modelData.purchase_type || ''],
      ['Contact Person', getContactPersonName()],
      [
        'Valid Until',
        modelData.valid_until
          ? new Date(modelData.valid_until).toLocaleDateString()
          : '',
      ],
      ['Supplier Ref No.', modelData.vendor_ref_no || ''],
      ['Payment Terms', modelData.payment_term_name || ''],
      ['Project Code', modelData.bp_project?.code || ''],
      ['Project Name', modelData.bp_project?.name || ''],
      ['Currency Type', modelData.currency_type || ''],
      [
        'Posting Date',
        modelData.posting_date
          ? new Date(modelData.posting_date).toLocaleDateString()
          : '',
      ],
      [
        'Due Date',
        modelData.due_date
          ? new Date(modelData.due_date).toLocaleDateString()
          : 'mm/dd/yyyy',
      ],
      ['Currency / Rate', ''],
      ['Exchange Rate', ''],
      ['Comments', modelData.remarks || ''],
      ['Branch', modelData.branch_name || ''],
      ['MRS Ref', modelData.mrs_no || ''],
      [
        'MRS Date',
        modelData.mrs_date
          ? new Date(modelData.mrs_date).toLocaleDateString()
          : '',
      ],
      [
        'Delivery Date',
        modelData.delivery_date
          ? new Date(modelData.delivery_date).toLocaleDateString()
          : '',
      ],
      ['Delivery Period (Days)', modelData.delivery_period || ''],
      ['Inco Terms', modelData.inco_terms || ''],
    ];

    headerData.forEach(([label, value], index) => {
      const rowNum = 3 + Math.floor(index / 2);
      const colNum = index % 2 === 0 ? 1 : 6;

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).value =
        label;
      worksheet.getCell(
        `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
      ).value = value;

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).style =
        { ...cellStyle, font: { bold: true } };

      if (label === 'Comments') {
        worksheet.getCell(
          `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
        ).style = {
          ...cellStyle,
          alignment: { wrapText: true, vertical: 'top' },
        };
      } else {
        worksheet.getCell(
          `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
        ).style = cellStyle;
      }
    });

    // 3. Items Section
    worksheet.addRow([]);

    const itemsTitleRow = worksheet.addRow(['Items']);
    itemsTitleRow.height = 20;

    worksheet.mergeCells(`A${itemsTitleRow.number}:S${itemsTitleRow.number}`);
    itemsTitleRow.getCell(1).style = sectionTitleStyle;

    const itemsHeader = worksheet.addRow([
      'Item No.',
      'Name',
      'Quantity',
      'UoM Code',
      'Unit Price',
      'Price Before Discount',
      'Discount %',
      'Discount',
      'Total (LC)',
      'Tax Code',
      'Tax Value',
      'Warehouse',
      'Department',
      'Employee',
      'Site',
      'Cost Center Code',
      'Cost Center Name',
      'Remarks',
      'Line Status',
      'Open Qty',
    ]);

    itemsHeader.eachCell((cell) => {
      cell.style = headerStyle;
    });

    // Items Data
    const validItems = modelData.items?.filter((item: any) => item.item_id);

    validItems?.forEach((item: any, index: number) => {
      const row = worksheet.addRow([
        // 1. Item No.
        item.item_no || '',
        // 2. Name
        item.item_name || '',
        // 3. Quantity
        item.quantity || '',
        // 4. UoM Code
        item.uom_name || item.uom_code || '',
        // 5. Unit Price
        item.unit_price || '',
        // 6. Price Before Discount
        item.sub_total || '',
        // 7. Discount %
        item.discount_percent || '',
        // 8. Discount
        item.discount || '',
        // 9. Total (LC)
        item.total || '',
        // 10. Tax Code
        item.tax_name || '',
        // 11. Tax Value
        item.tax_amount || '',
        // 12. Warehouse
        item.warehouse_name || '',
        // 13. Department
        modelData.owner?.department_id
          ? ` ${modelData.owner.department_id}`
          : '',
        // 14. Employee
        modelData.owner?.name || '',
        // 15. Site
        modelData.bp_project?.name || '',
        // 16. Cost Center Code
        item.cost_center_code || '',
        // 17. Cost Center Name
        item.cost_center_name || '',
        // 18. Remarks
        item.remarks || '',
        // 19. Line Status
        item.status === 1 ? 'Active' : 'Inactive',
        // 20. Open Qty
        item.remaining_qty || item.quantity || '',
      ]);

      // Apply cellStyle to ALL cells first
      row.eachCell((cell) => {
        cell.style = { ...cellStyle };
      });

      // Format number columns
      [3, 5, 6, 7, 8, 9, 11].forEach((colNum) => {
        const cell = row.getCell(colNum);
        const cellValue = cell.value;

        if (cellValue !== null && cellValue !== undefined && cellValue !== '') {
          const numValue = Number(cellValue);
          if (!isNaN(numValue)) {
            cell.numFmt = '#,##0.00';
            cell.style = {
              ...cellStyle,
              alignment: {
                horizontal: 'right' as const,
                vertical: 'middle' as const,
              },
            };
          }
        }
      });
    });

    // 4. Summary Section with Remarks
    worksheet.addRow([]);

    const summaryTitleRow = worksheet.addRow(['Summary']);
    summaryTitleRow.height = 20;
    worksheet.mergeCells(
      `A${summaryTitleRow.number}:S${summaryTitleRow.number}`,
    );
    summaryTitleRow.getCell(1).style = sectionTitleStyle;

    // Summary data including Remarks
    const summaryData = [
      ['Remarks', modelData.remarks || ''],
      ['Total Before Discount', modelData.sub_total || ''],
      ['Discount %', modelData.discount_percent || ''],
      ['Discount', modelData.discount || ''],
      ['Tax', modelData.tax || ''],
      ['Round Off', modelData.round_off || ''],
      ['Total', modelData.total || ''],
      ['Total Items', validItems?.length || 0],
      [
        'Total Quantity',
        validItems?.reduce(
          (sum: number, item: any) => sum + (Number(item.quantity) || 0),
          0,
        ) || 0,
      ],
    ];

    const validItemsLength = validItems?.length || 0;
    const startRow = itemsTitleRow.number + 3 + validItemsLength + 2;

    // Add summary data
    summaryData.forEach(([label, value], index) => {
      const rowNum = startRow + index;

      if (label === 'Remarks') {
        // Remarks row - span across multiple columns
        worksheet.getCell(`A${rowNum}`).value = label;
        worksheet.getCell(`A${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };

        // Put remarks in column B and merge across multiple columns
        worksheet.getCell(`B${rowNum}`).value = value;
        worksheet.mergeCells(`B${rowNum}:E${rowNum}`);

        worksheet.getCell(`B${rowNum}`).style = {
          ...cellStyle,
          alignment: { wrapText: true, vertical: 'top' },
        };
      } else {
        // Other summary rows
        worksheet.getCell(`A${rowNum}`).value = label;
        worksheet.getCell(`B${rowNum}`).value = value;

        worksheet.getCell(`A${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };

        // Format number cells
        const cell = worksheet.getCell(`B${rowNum}`);
        const cellValue = cell.value;
        if (cellValue !== null && cellValue !== undefined && cellValue !== '') {
          const numValue = Number(cellValue);
          if (!isNaN(numValue)) {
            cell.numFmt = '#,##0.00';
            cell.style = {
              ...cellStyle,
              alignment: {
                horizontal: 'left' as const,
                vertical: 'middle' as const,
              },
            };
          } else {
            cell.style = cellStyle;
          }
        } else {
          cell.style = cellStyle;
        }

        // Highlight the "Total" row
        if (label === 'Total') {
          worksheet.getCell(`A${rowNum}`).style = {
            ...cellStyle,
            font: { bold: true, color: { argb: 'FFFFFFFF' } },
            fill: {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FF0070C0' },
            },
          };
          worksheet.getCell(`B${rowNum}`).style = {
            ...cellStyle,
            font: { bold: true, color: { argb: 'FFFFFFFF' } },
            fill: {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FF0070C0' },
            },
            numFmt: '#,##0.00',
            alignment: { horizontal: 'right' as const },
          };
        }
      }
    });

    // Set column widths for 19 item columns
    const columnWidths = [
      { width: 12 }, // Item No.
      { width: 25 }, // Name
      { width: 10 }, // Quantity
      { width: 10 }, // UoM Code
      { width: 12 }, // Unit Price
      { width: 20 }, // Price Before Discount
      { width: 12 }, // Discount %
      { width: 12 }, // Discount
      { width: 12 }, // Total (LC)
      { width: 12 }, // Tax Code
      { width: 12 }, // Tax Value
      { width: 20 }, // Warehouse
      { width: 15 }, // Department
      { width: 20 }, // Employee
      { width: 15 }, // Site
      { width: 15 }, // Cost Center Code
      { width: 20 }, // Cost Center Name
      { width: 25 }, // Remarks
      { width: 12 }, // Line Status
      { width: 10 }, // Open Qty
    ];

    worksheet.columns = columnWidths;

    worksheet.getColumn(1).width = 15;
    worksheet.getColumn(2).width = 20;
    worksheet.getColumn(6).width = 15;
    worksheet.getColumn(7).width = 25;

    worksheet.eachRow((row, rowNumber) => {
      row.eachCell((cell) => {
        if (
          cell.value &&
          typeof cell.value === 'string' &&
          cell.value.length > 50
        ) {
          cell.alignment = { wrapText: true };
        }
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const data = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  }

  ////////////PURCHASE RETURN/////////////
  async excelRecordPurchaseReturn(modelData: any, page: string): Promise<void> {
    console.log('purchaseReturnModelData', modelData);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Purchase Return');

    // Styles
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16, color: { argb: 'FF000000' } },
      alignment: { horizontal: 'center' as const },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'f2f2f2' },
      },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      alignment: { horizontal: 'left' as const },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      font: { color: { argb: 'FF000000' } },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
      alignment: {
        horizontal: 'left' as const,
        vertical: 'middle' as const,
      },
    };

    const numberCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: {
        horizontal: 'right' as const,
        vertical: 'middle' as const,
      },
      numFmt: '#,##0.00',
    };

    // Helper function to format number cells safely
    const formatNumberCell = (
      cell: ExcelJS.Cell,
      style: Partial<ExcelJS.Style>,
    ) => {
      if (
        cell.value === null ||
        cell.value === undefined ||
        cell.value === ''
      ) {
        cell.style = cellStyle;
        return;
      }

      const num = Number(cell.value);
      if (!isNaN(num)) {
        cell.numFmt = '#,##0.00';
        cell.style = style;
      } else {
        cell.style = cellStyle;
      }
    };

    // Helper function to format date
    const formatDate = (dateString: string | null | undefined): string => {
      if (!dateString) return '';
      try {
        return new Date(dateString).toLocaleDateString();
      } catch (e) {
        return dateString;
      }
    };

    // 1. Main Title
    const titleRow = worksheet.addRow(['PURCHASE RETURN']);
    titleRow.height = 25;
    worksheet.mergeCells('A1:Q1');
    titleRow.getCell(1).style = titleStyle;

    // 2. Header Information
    const headerTitleRow = worksheet.addRow([
      'Return Information',
      '',
      '',
      '',
      '',
      '',
    ]);
    headerTitleRow.height = 20;
    worksheet.mergeCells(`A${headerTitleRow.number}:Q${headerTitleRow.number}`);
    headerTitleRow.getCell(1).style = sectionTitleStyle;

    // Extract data from model
    const returnData = modelData.data || modelData;

    // Header Data - Organized in two columns
    const headerData = [
      ['Supplier', returnData.vendor?.code || ''],
      ['Return No', returnData.return_no || ''],
      ['Name', returnData.name || returnData.vendor?.name || ''],
      ['Status', returnData.status || ''],
      ['Contact Person', returnData.vendor?.contactPersons?.[0]?.name || ''],
      ['Document Date', formatDate(returnData.return_date)],
      ['Supplier Ref No.', returnData.vendor_ref_no || ''],
      ['Posting Date', formatDate(returnData.posting_date)],
      ['Due Date', formatDate(returnData.due_date)],
      ['Payment Terms', returnData.payment_term_name || ''],
      [
        'Project',
        returnData.bp_project_id ? ` ${returnData.bp_project_id}` : '',
      ],
      ['Comments', returnData.narration || ''],
      ['Branch', returnData.branch_name || ''],
      ['Currency Type', returnData.currency_type || ''],
      [
        'Currency / Rate',
        returnData.currency_id ? ` ${returnData.currency_id}` : '',
      ],
      ['Exchange Rate', ''],
      ['Bill/Do No', returnData.bill_no || ''],
      ['Bill/Do Date', formatDate(returnData.bill_date)],
      ['Reason', returnData.remarks || ''],
    ];

    // Add header data in two columns
    headerData.forEach(([label, value], index) => {
      const rowNum = 3 + Math.floor(index / 2);
      const colNum = index % 2 === 0 ? 1 : 9; // Column A and Column I

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).value =
        label;
      worksheet.getCell(
        `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
      ).value = value;

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).style =
        { ...cellStyle, font: { bold: true } };

      // For Comments and Reason fields, allow text wrapping
      if (label === 'Comments' || label === 'Reason') {
        worksheet.getCell(
          `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
        ).style = {
          ...cellStyle,
          alignment: { wrapText: true, vertical: 'top' },
        };
      } else {
        worksheet.getCell(
          `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
        ).style = cellStyle;
      }
    });

    // 3. Items Section
    worksheet.addRow([]);

    const itemsTitleRow = worksheet.addRow(['Items']);
    itemsTitleRow.height = 20;

    worksheet.mergeCells(`A${itemsTitleRow.number}:Q${itemsTitleRow.number}`);
    itemsTitleRow.getCell(1).style = sectionTitleStyle;

    const itemsHeader = worksheet.addRow([
      'Item No.',
      'Name',
      'Quantity',
      'UoM Code',
      'Unit Price',
      'Discount',
      'Tax Code',
      'Tax Value',
      'Total (LC)',
      'Warehouse',
      'Department',
      'Employee',
      'Site',
      'Cost Center',
      'Remarks',
      'Line Status',
      'Open Qty',
    ]);

    itemsHeader.eachCell((cell) => {
      cell.style = headerStyle;
    });

    // Items Data
    const validItems = returnData.items?.filter((item: any) => item.item_id);

    validItems?.forEach((item: any, index: number) => {
      const row = worksheet.addRow([
        // 1. Item No.
        item.item_no || '',
        // 2. Name
        item.item_name || '',
        // 3. Quantity
        item.quantity || '',
        // 4. UoM Code
        item.uom_code || '',
        // 5. Unit Price
        item.unit_price || '',
        // 6. Discount
        item.discount || '',
        // 7. Tax Code
        item.tax_code || '',
        // 8. Tax Value
        item.tax_amount || '',
        // 9. Total (LC)
        item.total || '',
        // 10. Warehouse
        item.warehouse_name || '',
        // 11. Department
        item.cost_head_1_type || '',
        // 12. Employee
        returnData.sales_emp_id ? ` ${returnData.sales_emp_id}` : '',
        // 13. Site
        item.location_id || '',
        // 14. Cost Center
        item.cost_center_id ? `${item.cost_center_id}` : '',
        // 15. Remarks
        item.remarks || '',
        // 16. Line Status
        item.status === 1 ? 'Active' : 'Inactive',
        // 17. Open Qty
        item.remaining_qty || '',
      ]);

      // Apply cellStyle to ALL cells first
      row.eachCell((cell) => {
        cell.style = { ...cellStyle };
      });

      // Apply number formatting to numeric columns
      [3, 5, 6, 8, 9, 17].forEach((colNum) => {
        const cell = row.getCell(colNum);
        const cellValue = cell.value;

        if (cellValue !== null && cellValue !== undefined && cellValue !== '') {
          const numValue = Number(cellValue);
          if (!isNaN(numValue)) {
            cell.numFmt = '#,##0.00';
            cell.style = {
              ...cellStyle,
              alignment: {
                horizontal: 'right' as const,
                vertical: 'middle' as const,
              },
            };
          }
        }
      });
    });

    // 4. Summary Section
    worksheet.addRow([]);

    const summaryTitleRow = worksheet.addRow(['Summary']);
    summaryTitleRow.height = 20;
    worksheet.mergeCells(
      `A${summaryTitleRow.number}:Q${summaryTitleRow.number}`,
    );
    summaryTitleRow.getCell(1).style = sectionTitleStyle;

    // Summary data
    const summaryData = [
      ['Sub Total', returnData.sub_total || 0],
      ['Discount %', returnData.discount_percent || 0],
      ['Discount', returnData.discount || 0],
      ['Tax', returnData.tax || 0],
      ['Freight', returnData.freight || 0],
      ['Round Off', returnData.round_off || 0],
      ['Total', returnData.total || 0],
      ['Total Items', validItems?.length || 0],
      [
        'Total Quantity',
        validItems?.reduce(
          (sum: number, item: any) => sum + (Number(item.quantity) || 0),
          0,
        ) || 0,
      ],
    ];

    const validItemsLength = validItems?.length || 0;
    const startRow = itemsTitleRow.number + 3 + validItemsLength + 2;

    // Add summary data
    summaryData.forEach(([label, value], index) => {
      const rowNum = startRow + index;

      worksheet.getCell(`A${rowNum}`).value = label;
      worksheet.getCell(`B${rowNum}`).value = value;

      worksheet.getCell(`A${rowNum}`).style = {
        ...cellStyle,
        font: { bold: true },
      };

      // Apply number formatting for numeric values
      const cell = worksheet.getCell(`B${rowNum}`);
      const cellValue = cell.value;
      if (cellValue !== null && cellValue !== undefined && cellValue !== '') {
        const numValue = Number(cellValue);
        if (!isNaN(numValue)) {
          cell.numFmt = '#,##0.00';
          cell.style = {
            ...cellStyle,
            alignment: {
              horizontal: 'right' as const,
              vertical: 'middle' as const,
            },
          };
        }
      }
    });

    // 5. Additional Remarks Section (if exists)
    if (
      returnData.remarks &&
      returnData.remarks !== (returnData.narration || '')
    ) {
      const remarksRowNum = startRow + summaryData.length + 1;

      worksheet.getCell(`A${remarksRowNum}`).value = 'Additional Remarks';
      worksheet.getCell(`A${remarksRowNum}`).style = {
        ...cellStyle,
        font: { bold: true },
      };

      worksheet.getCell(`B${remarksRowNum}`).value = returnData.remarks;
      worksheet.mergeCells(`B${remarksRowNum}:Q${remarksRowNum}`);
      worksheet.getCell(`B${remarksRowNum}`).style = {
        ...cellStyle,
        alignment: { wrapText: true, vertical: 'top' },
      };
    }

    // Set column widths
    const columnWidths = [
      12, // Item No.
      25, // Name
      10, // Quantity
      10, // UoM Code
      12, // Unit Price
      12, // Discount
      10, // Tax Code
      12, // Tax Value
      12, // Total (LC)
      15, // Warehouse
      12, // Department
      15, // Employee
      10, // Site
      15, // Cost Center
      20, // Remarks
      12, // Line Status
      10, // Open Qty
    ];

    columnWidths.forEach((width, index) => {
      worksheet.getColumn(index + 1).width = width;
    });

    // Adjust specific columns for better readability
    worksheet.getColumn(2).width = 30; // Name
    worksheet.getColumn(10).width = 20; // Warehouse
    worksheet.getColumn(14).width = 20; // Cost Center
    worksheet.getColumn(15).width = 25; // Remarks

    // Enable text wrapping for long content
    worksheet.eachRow((row, rowNumber) => {
      row.eachCell((cell) => {
        if (
          cell.value &&
          typeof cell.value === 'string' &&
          cell.value.length > 50
        ) {
          cell.alignment = { wrapText: true, vertical: 'top' };
        }
      });
    });

    // Generate and save Excel file
    const buffer = await workbook.xlsx.writeBuffer();
    const data = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  }

  ////////////PURCHASE ADVANCE PAYMENT/////////////
  async excelRecordPurchaseAdvancePay(
    modelData: any,
    page: string,
  ): Promise<void> {
    console.log('purchaseAdvancePayModelData', modelData);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Purchase Advance Payment');

    // Styles
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16, color: { argb: 'FF000000' } },
      alignment: { horizontal: 'center' as const },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'f2f2f2' },
      },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      alignment: { horizontal: 'left' as const },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      font: { color: { argb: 'FF000000' } },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
      alignment: {
        horizontal: 'left' as const,
        vertical: 'middle' as const,
      },
    };

    const numberCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: {
        horizontal: 'right' as const,
        vertical: 'middle' as const,
      },
      numFmt: '#,##0.00',
    };

    // Helper function to format number cells safely
    const formatNumberCell = (
      cell: ExcelJS.Cell,
      style: Partial<ExcelJS.Style>,
    ) => {
      if (
        cell.value === null ||
        cell.value === undefined ||
        cell.value === ''
      ) {
        cell.style = cellStyle;
        return;
      }

      const num = Number(cell.value);
      if (!isNaN(num)) {
        cell.numFmt = '#,##0.00';
        cell.style = style;
      } else {
        cell.style = cellStyle;
      }
    };

    // Helper function to format date
    const formatDate = (dateString: string | null | undefined): string => {
      if (!dateString) return '';
      try {
        return new Date(dateString).toLocaleDateString();
      } catch (e) {
        return dateString;
      }
    };

    // 1. Main Title
    const titleRow = worksheet.addRow(['PURCHASE ADVANCE PAYMENT']);
    titleRow.height = 25;
    worksheet.mergeCells('A1:Q1');
    titleRow.getCell(1).style = titleStyle;

    // 3. Header Information
    const headerTitleRow = worksheet.addRow([
      'Advance Payment Information',
      '',
      '',
      '',
      '',
      '',
    ]);
    headerTitleRow.height = 20;
    worksheet.mergeCells(`A${headerTitleRow.number}:T${headerTitleRow.number}`);
    headerTitleRow.getCell(1).style = sectionTitleStyle;

    // Extract data from model
    const advanceData = modelData.data || modelData;

    // Header Data - Organized in two columns
    const headerData = [
      ['Location', advanceData.location_id ? '' : ''],
      ['Advance Payment No', advanceData.invoice_no || ''],
      ['Supplier Code', advanceData.vendor?.code || ''],
      ['Status', advanceData.status || ''],
      ['Name', advanceData.name || advanceData.vendor?.name || ''],
      ['Document Date', formatDate(advanceData.invoice_date)],
      ['Contact Person', advanceData.vendor?.contactPersons?.[0]?.name || ''],
      ['Delivery Date', formatDate(advanceData.delivery_date)],
      ['Supplier Ref No.', advanceData.vendor_ref_no || ''],
      ['Transaction Type', advanceData.transaction_type || ''],
      ['Payment Terms', advanceData.payment_term_name || ''],
      ['Currency Type', advanceData.currency_type || ''],
      [
        'Currency / Rate',
        advanceData.currency_id ? ` ${advanceData.currency_id}` : '',
      ],
      ['Exchange Rate', ''],
      ['Purchase Type', advanceData.purchase_type || ''],
      ['Branch', advanceData.branch_name || ''],
      ['Project', advanceData.bp_project?.code || ''],
      ['Project Name', advanceData.bp_project?.name || ''],
      ['Comments', advanceData.narration || ''],
      ['Posting Date', formatDate(advanceData.posting_date)],
      ['Due Date', formatDate(advanceData.due_date)],
    ];

    // Add header data in two columns
    headerData.forEach(([label, value], index) => {
      const rowNum = (modelData.company ? 6 : 3) + Math.floor(index / 2);
      const colNum = index % 2 === 0 ? 1 : 11; // Column A and Column K

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).value =
        label;
      worksheet.getCell(
        `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
      ).value = value;

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).style =
        { ...cellStyle, font: { bold: true } };

      // For Comments field, allow text wrapping
      if (label === 'Comments') {
        worksheet.getCell(
          `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
        ).style = {
          ...cellStyle,
          alignment: { wrapText: true, vertical: 'top' },
        };
      } else {
        worksheet.getCell(
          `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
        ).style = cellStyle;
      }
    });

    // 4. Items Section
    worksheet.addRow([]);

    const itemsTitleRow = worksheet.addRow(['Items']);
    itemsTitleRow.height = 20;

    worksheet.mergeCells(`A${itemsTitleRow.number}:T${itemsTitleRow.number}`);
    itemsTitleRow.getCell(1).style = sectionTitleStyle;

    const itemsHeader = worksheet.addRow([
      'Item No.',
      'Name',
      'Quantity',
      'UoM Code',
      'Unit Price',
      'Price Before Discount',
      'Discount %',
      'Discount',
      'Total (LC)',
      'Tax Code',
      'Tax Value',
      'Warehouse',
      'Department',
      'Employee',
      'Site',
      'Cost Center Code',
      'Cost Center Name',
      'G/L Account',
      'Remarks',
      'Line Status',
      'Open Qty',
    ]);

    itemsHeader.eachCell((cell) => {
      cell.style = headerStyle;
    });

    // Items Data
    const validItems = advanceData.items?.filter((item: any) => item.item_id);

    validItems?.forEach((item: any, index: number) => {
      const row = worksheet.addRow([
        // 1. Item No.
        item.item_no || '',
        // 2. Name
        item.item_name || '',
        // 3. Quantity
        item.quantity || '',
        // 4. UoM Code
        item.uom_code || '',
        // 5. Unit Price
        item.unit_price || '',
        // 6. Price Before Discount
        item.sub_total || '',
        // 7. Discount %
        item.discount_percent || '',
        // 8. Discount
        item.discount || '',
        // 9. Total
        item.total_after_discount || item.total || '',
        // 10. Tax Code
        item.tax_code || '',
        // 11. Tax Value
        item.tax_amount || '',
        // 12. Warehouse
        item.warehouse_name || '',
        // 13. Department (from buyer)
        advanceData.buyer?.department_id
          ? ` ${advanceData.buyer.department_id}`
          : '',
        // 14. Employee (from buyer)
        advanceData.buyer?.name || '',
        // 15. Site (using location)
        advanceData.location_id || '',
        // 16. Cost Center Code
        item.cost_center_id ? `${item.cost_center_id}` : '',
        // 17. Cost Center Name (using cost_head codes)
        [item.cost_head_1_code, item.cost_head_2_code, item.cost_head_3_code]
          .filter((code) => code && code.trim() !== '')
          .join(' / ') || '',
        // 18. G/L Account (inventory account)
        item.inventory_account_id ? `${item.inventory_account_id}` : '',
        // 19. Remarks
        item.remarks || '',
        // 20. Line Status
        item.status === 1 ? 'Active' : 'Inactive',
        // 21. Open Qty
        item.remaining_qty || '',
      ]);

      // Apply cellStyle to ALL cells first
      row.eachCell((cell) => {
        cell.style = { ...cellStyle };
      });

      // Apply number formatting to numeric columns
      [3, 5, 6, 7, 8, 9, 11, 21].forEach((colNum) => {
        const cell = row.getCell(colNum);
        const cellValue = cell.value;

        if (cellValue !== null && cellValue !== undefined && cellValue !== '') {
          const numValue = Number(cellValue);
          if (!isNaN(numValue)) {
            cell.numFmt = '#,##0.00';
            cell.style = {
              ...cellStyle,
              alignment: {
                horizontal: 'right' as const,
                vertical: 'middle' as const,
              },
            };
          }
        }
      });
    });

    // 5. Summary Section
    worksheet.addRow([]);

    const summaryTitleRow = worksheet.addRow(['Summary']);
    summaryTitleRow.height = 20;
    worksheet.mergeCells(
      `A${summaryTitleRow.number}:T${summaryTitleRow.number}`,
    );
    summaryTitleRow.getCell(1).style = sectionTitleStyle;

    // Summary data
    const summaryData = [
      ['Sub Total', advanceData.sub_total || 0],
      ['Discount %', advanceData.discount_percent || 0],
      ['Discount', advanceData.discount || 0],
      ['Tax', advanceData.tax || 0],
      ['Freight', advanceData.freight || 0],
      ['Round Off', advanceData.round_off || 0],
      ['Total', advanceData.total || 0],
      ['Applied Amount', advanceData.applied_amount || 0],
      ['Paid Amount', advanceData.paid_amount || 0],
      ['Balance Amount', advanceData.balance_amount || 0],
      ['Gross Amount', advanceData.gross_amount || 0],
    ];

    const validItemsLength = validItems?.length || 0;
    const startRow = itemsTitleRow.number + 3 + validItemsLength + 2;

    // Add summary data
    summaryData.forEach(([label, value], index) => {
      const rowNum = startRow + index;

      worksheet.getCell(`A${rowNum}`).value = label;
      worksheet.getCell(`B${rowNum}`).value = value;

      worksheet.getCell(`A${rowNum}`).style = {
        ...cellStyle,
        font: { bold: true },
      };

      // Apply number formatting
      const cell = worksheet.getCell(`B${rowNum}`);
      const cellValue = cell.value;
      if (cellValue !== null && cellValue !== undefined && cellValue !== '') {
        const numValue = Number(cellValue);
        if (!isNaN(numValue)) {
          cell.numFmt = '#,##0.00';
          cell.style = {
            ...cellStyle,
            alignment: {
              horizontal: 'right' as const,
              vertical: 'middle' as const,
            },
          };
        }
      }
    });

    // 6. Additional Remarks
    if (advanceData.remarks) {
      const remarksRowNum = startRow + summaryData.length + 1;

      worksheet.getCell(`A${remarksRowNum}`).value = 'Additional Remarks';
      worksheet.getCell(`A${remarksRowNum}`).style = {
        ...cellStyle,
        font: { bold: true },
      };

      worksheet.getCell(`B${remarksRowNum}`).value = advanceData.remarks;
      worksheet.mergeCells(`B${remarksRowNum}:T${remarksRowNum}`);
      worksheet.getCell(`B${remarksRowNum}`).style = {
        ...cellStyle,
        alignment: { wrapText: true, vertical: 'top' },
      };
    }

    // Set column widths
    const columnWidths = [
      12, // Item No.
      25, // Name
      10, // Quantity
      10, // UoM Code
      12, // Unit Price
      18, // Price Before Discount
      10, // Discount %
      12, // Discount
      12, // Total (LC)
      10, // Tax Code
      12, // Tax Value
      15, // Warehouse
      12, // Department
      15, // Employee
      10, // Site
      15, // Cost Center Code
      20, // Cost Center Name
      12, // G/L Account
      20, // Remarks
      12, // Line Status
      10, // Open Qty
    ];

    columnWidths.forEach((width, index) => {
      worksheet.getColumn(index + 1).width = width;
    });

    // Adjust specific columns for better readability
    worksheet.getColumn(2).width = 30; // Name
    worksheet.getColumn(12).width = 20; // Warehouse
    worksheet.getColumn(17).width = 25; // Cost Center Name
    worksheet.getColumn(19).width = 25; // Remarks

    // Enable text wrapping for long content
    worksheet.eachRow((row, rowNumber) => {
      row.eachCell((cell) => {
        if (
          cell.value &&
          typeof cell.value === 'string' &&
          cell.value.length > 50
        ) {
          cell.alignment = { wrapText: true, vertical: 'top' };
        }
      });
    });

    // Generate and save Excel file
    const buffer = await workbook.xlsx.writeBuffer();
    const data = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  }

  ////////////PURCHASE ENQUIRY/////////////
  async excelRecordPurchaseEnquiry(
    modelData: any,
    page: string,
  ): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Purchase Enquiry');

    // Styles
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16, color: { argb: 'FF000000' } },
      alignment: { horizontal: 'center' as const },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'f2f2f2' },
      },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      alignment: { horizontal: 'left' as const },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      font: { color: { argb: 'FF000000' } },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
      alignment: {
        horizontal: 'left' as const,
        vertical: 'middle' as const,
      },
    };

    const numberCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: {
        horizontal: 'right' as const,
        vertical: 'middle' as const,
      },
      numFmt: '#,##0.00',
    };

    // 1. Main Title
    const titleRow = worksheet.addRow(['PURCHASE ENQUIRY']);
    titleRow.height = 25;
    worksheet.mergeCells('A1:K1');
    titleRow.getCell(1).style = titleStyle;

    // 2. Header Information
    const headerTitleRow = worksheet.addRow([
      'Enquiry Information',
      '',
      '',
      '',
      '',
      '',
    ]);
    headerTitleRow.height = 20;
    worksheet.mergeCells(`A${headerTitleRow.number}:L${headerTitleRow.number}`);
    headerTitleRow.getCell(1).style = sectionTitleStyle;

    // Header Data
    const headerData = [
      ['Location', ''],

      ['Enquiry No', modelData.enquiry_no || ''],
      ['Type', modelData.type || ''],
      ['Purchase Type', modelData.purchase_type || ''],
      ['Status', modelData.status || ''],
      ['Prepared By', modelData.preferedBy?.name || ''],
      [
        'Document Date',
        modelData.document_date
          ? new Date(modelData.document_date).toLocaleDateString()
          : '',
      ],
      ['Project Code', modelData.bp_project?.code || ''],
      ['Project Name', modelData.bp_project?.name || ''],
      [
        'Valid Until',
        modelData.valid_until
          ? new Date(modelData.valid_until).toLocaleDateString()
          : '',
      ],
      ['Comments', modelData.remarks || ''],
      ['Branch', modelData.branch_name || ''],
      ['MRS Ref', modelData.mrs_no || ''],
      [
        'MRS Date',
        modelData.mrs_date
          ? new Date(modelData.mrs_date).toLocaleDateString()
          : '',
      ],
      [
        'Posting Date',
        modelData.posting_date
          ? new Date(modelData.posting_date).toLocaleDateString()
          : '',
      ],
      [
        'Delivery Date',
        modelData.delivery_date
          ? new Date(modelData.delivery_date).toLocaleDateString()
          : '',
      ],
      [
        'Due Date',
        modelData.due_date
          ? new Date(modelData.due_date).toLocaleDateString()
          : '',
      ],
    ];

    headerData.forEach(([label, value], index) => {
      const rowNum = 3 + Math.floor(index / 2);
      const colNum = index % 2 === 0 ? 1 : 6;

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).value =
        label;
      worksheet.getCell(
        `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
      ).value = value;

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).style =
        { ...cellStyle, font: { bold: true } };

      if (label === 'Comments') {
        worksheet.getCell(
          `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
        ).style = {
          ...cellStyle,
          alignment: { wrapText: true, vertical: 'top' },
        };
      } else {
        worksheet.getCell(
          `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
        ).style = cellStyle;
      }
    });

    // 3. Items Section
    worksheet.addRow([]);

    const itemsTitleRow = worksheet.addRow(['Items']);
    itemsTitleRow.height = 20;

    worksheet.mergeCells(`A${itemsTitleRow.number}:K${itemsTitleRow.number}`);
    itemsTitleRow.getCell(1).style = sectionTitleStyle;

    const itemsHeader = worksheet.addRow([
      'Item No.',
      'Name',
      'Quantity',
      'UoM Code',
      'Unit Price',
      'Discount %',
      'Gross Amt',
      'VAT %',
      'VAT Amt',
      'Total Amt',

      'Remarks',
    ]);

    itemsHeader.eachCell((cell) => {
      cell.style = headerStyle;
    });

    // Items Data
    const validItems = modelData.items?.filter((item: any) => item.item_id);

    validItems?.forEach((item: any, index: number) => {
      const row = worksheet.addRow([
        // 1. Item No.
        item.item_no || '',
        // 2. Name
        item.item_name || '',
        // 3. Quantity
        item.quantity || '',
        // 4. UoM Code
        item.uom_name || item.uom_code || '',
        // 5. Warehouse
        // item.warehouse_name || '',
        // // 6. Department
        // modelData.preferedBy?.department_id ? ` ${modelData.preferedBy.department_id}` : '',
        // // 7. Employee
        // modelData.preferedBy?.name || '',
        // // 8. Site
        // modelData.bp_project?.name || '',
        // // 9. Cost Center Code
        // item.cost_center_code || '',
        // // 10. Cost Center Name
        // item.cost_center_name || '',
        '',
        '',
        '',
        '',
        '',
        '',
        // 11. Remarks
        item.remarks || '',
      ]);

      row.eachCell((cell) => {
        cell.style = { ...cellStyle };
      });

      const quantityCell = row.getCell(3);
      const quantityValue = quantityCell.value;
      if (
        quantityValue !== null &&
        quantityValue !== undefined &&
        quantityValue !== ''
      ) {
        const numValue = Number(quantityValue);
        if (!isNaN(numValue)) {
          quantityCell.numFmt = '#,##0.00';
          quantityCell.style = {
            ...cellStyle,
            alignment: {
              horizontal: 'right' as const,
              vertical: 'middle' as const,
            },
          };
        }
      }
    });

    // 4. Suppliers Section
    if (modelData.suppliers && modelData.suppliers.length > 0) {
      worksheet.addRow([]);

      const suppliersTitleRow = worksheet.addRow(['Suppliers']);
      suppliersTitleRow.height = 20;
      worksheet.mergeCells(
        `A${suppliersTitleRow.number}:D${suppliersTitleRow.number}`,
      );
      suppliersTitleRow.getCell(1).style = sectionTitleStyle;

      const suppliersHeader = worksheet.addRow([
        'Supplier Code',
        'Supplier Name',
        '',
        '',
      ]);

      suppliersHeader.eachCell((cell) => {
        cell.style = headerStyle;
      });

      // Suppliers Data
      modelData.suppliers.forEach((supplier: any, index: number) => {
        const row = worksheet.addRow([
          supplier.code || '',
          supplier.name || '',
          '',
          '',
        ]);

        row.eachCell((cell) => {
          cell.style = { ...cellStyle };
        });
      });
    }

    // 5. Summary Section with Remarks
    worksheet.addRow([]);

    const summaryTitleRow = worksheet.addRow(['Summary']);
    summaryTitleRow.height = 20;
    worksheet.mergeCells(
      `A${summaryTitleRow.number}:E${summaryTitleRow.number}`,
    );
    summaryTitleRow.getCell(1).style = sectionTitleStyle;

    const summaryData = [
      ['Remarks', modelData.remarks || ''],
      //  ['Total Items', validItems?.length || 0],
      //['Total Quantity', validItems?.reduce((sum: number, item: any) => sum + (Number(item.quantity) || 0), 0) || 0],
      // ['Total Suppliers', modelData.suppliers?.length || 0]
    ];

    const validItemsLength = validItems?.length || 0;
    const suppliersLength = modelData.suppliers?.length || 0;
    const extraRows = suppliersLength > 0 ? 3 + suppliersLength : 0;

    const startRow =
      itemsTitleRow.number + 3 + validItemsLength + extraRows + 2;

    // Add summary data
    summaryData.forEach(([label, value], index) => {
      const rowNum = startRow + index;

      if (label === 'Remarks') {
        worksheet.getCell(`A${rowNum}`).value = label;
        worksheet.getCell(`A${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };

        worksheet.getCell(`B${rowNum}`).value = value;
        worksheet.mergeCells(`B${rowNum}:L${rowNum}`);

        worksheet.getCell(`B${rowNum}`).style = {
          ...cellStyle,
          alignment: { wrapText: true, vertical: 'top' },
        };
      } else {
        worksheet.getCell(`A${rowNum}`).value = label;
        worksheet.getCell(`B${rowNum}`).value = value;

        worksheet.getCell(`A${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };

        if (label === 'Total Quantity') {
          const cell = worksheet.getCell(`B${rowNum}`);
          const cellValue = cell.value;
          if (
            cellValue !== null &&
            cellValue !== undefined &&
            cellValue !== ''
          ) {
            const numValue = Number(cellValue);
            if (!isNaN(numValue)) {
              cell.numFmt = '#,##0.00';
              cell.style = {
                ...cellStyle,
                alignment: {
                  horizontal: 'left' as const,
                  vertical: 'middle' as const,
                },
              };
            }
          }
        } else {
          worksheet.getCell(`B${rowNum}`).style = cellStyle;
        }
      }
    });

    const columnWidths = [
      { width: 12 }, // Item No.
      { width: 25 }, // Name
      { width: 10 }, // Quantity
      { width: 10 }, // UoM Code
      { width: 20 }, // Warehouse
      { width: 15 }, // Department
      { width: 20 }, // Employee
      { width: 15 }, // Site
      { width: 15 }, // Cost Center Code
      { width: 20 }, // Cost Center Name
      { width: 25 }, // Remarks
    ];

    worksheet.columns = columnWidths;

    // Adjust width for header info columns
    worksheet.getColumn(1).width = 15;
    worksheet.getColumn(2).width = 20;
    worksheet.getColumn(6).width = 15;
    worksheet.getColumn(7).width = 25;

    // Auto-fit rows for better visibility
    worksheet.eachRow((row, rowNumber) => {
      row.eachCell((cell) => {
        if (
          cell.value &&
          typeof cell.value === 'string' &&
          cell.value.length > 50
        ) {
          cell.alignment = { wrapText: true };
        }
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const data = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  }

  ////////////PURCHASE RECEIPT/////////////
  async excelRecordPurchaseReceipt(
    modelData: any,
    page: string,
  ): Promise<void> {
    console.log('purchaseReceiptModelData', modelData);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Purchase Receipt');

    // Styles
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16, color: { argb: 'FF000000' } },
      alignment: { horizontal: 'center' as const },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'f2f2f2' },
      },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      alignment: { horizontal: 'left' as const },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      font: { color: { argb: 'FF000000' } },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
      alignment: {
        horizontal: 'left' as const,
        vertical: 'middle' as const,
      },
    };

    const numberCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: {
        horizontal: 'right' as const,
        vertical: 'middle' as const,
      },
      numFmt: '#,##0.00',
    };

    // Helper function to get contact person name
    const getContactPersonName = () => {
      if (modelData.vendor?.contactPersons?.length > 0) {
        return modelData.vendor.contactPersons[0].name || '';
      }
      return '';
    };

    // 1. Main Title
    const titleRow = worksheet.addRow(['PURCHASE RECEIPT']);
    titleRow.height = 25;
    worksheet.mergeCells('A1:K1');
    titleRow.getCell(1).style = titleStyle;

    // 2. Header Information
    const headerTitleRow = worksheet.addRow([
      'Receipt Information',
      '',
      '',
      '',
      '',
      '',
    ]);
    headerTitleRow.height = 20;
    worksheet.mergeCells(`A${headerTitleRow.number}:L${headerTitleRow.number}`);
    headerTitleRow.getCell(1).style = sectionTitleStyle;

    // Header Data
    const headerData = [
      ['Location', ''],
      ['Receipt No', modelData.receipt_no || ''],
      ['Supplier Code', modelData.vendor?.code || ''],
      ['Status', modelData.status || ''],
      ['Name', modelData.vendor?.name || ''],
      [
        'Document Date',
        modelData.receipt_date
          ? new Date(modelData.receipt_date).toLocaleDateString()
          : '',
      ],
      ['Contact Person', getContactPersonName()],
      [
        'Delivery Date',
        modelData.delivery_date
          ? new Date(modelData.delivery_date).toLocaleDateString()
          : '',
      ],
      ['Supplier Ref No.', modelData.vendor_ref_no || ''],
      ['Payment Terms', modelData.payment_term_name || ''],
      ['Purchase Type', modelData.purchase_type || ''],
      ['Currency Type', modelData.currency_type || ''],
      ['Project Code', modelData.bp_project?.code || ''],
      ['Currency / Rate', ''],
      ['Exchange Rate', ''],
      ['Project Name', modelData.bp_project?.name || ''],
      ['Comments', modelData.remarks || ''],
      ['Branch', modelData.branch_name || ''],
      [
        'Posting Date',
        modelData.posting_date
          ? new Date(modelData.posting_date).toLocaleDateString()
          : '',
      ],
      [
        'Due Date',
        modelData.due_date
          ? new Date(modelData.due_date).toLocaleDateString()
          : 'mm/dd/yyyy',
      ],
      ['MRS Ref', modelData.mrs_no || ''],
      [
        'MRS Date',
        modelData.mrs_date
          ? new Date(modelData.mrs_date).toLocaleDateString()
          : '',
      ],
      ['Bill/Do No', modelData.bill_no || ''],
      [
        'Bill/Do Date',
        modelData.bill_date
          ? new Date(modelData.bill_date).toLocaleDateString()
          : '',
      ],
    ];

    // Add header data in two columns
    headerData.forEach(([label, value], index) => {
      const rowNum = 3 + Math.floor(index / 2);
      const colNum = index % 2 === 0 ? 1 : 6;

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).value =
        label;
      worksheet.getCell(
        `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
      ).value = value;

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).style =
        { ...cellStyle, font: { bold: true } };

      if (label === 'Comments') {
        worksheet.getCell(
          `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
        ).style = {
          ...cellStyle,
          alignment: { wrapText: true, vertical: 'top' },
        };
      } else {
        worksheet.getCell(
          `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
        ).style = cellStyle;
      }
    });

    // 3. Items Section
    worksheet.addRow([]);

    const itemsTitleRow = worksheet.addRow(['Items']);
    itemsTitleRow.height = 20;

    worksheet.mergeCells(`A${itemsTitleRow.number}:T${itemsTitleRow.number}`);
    itemsTitleRow.getCell(1).style = sectionTitleStyle;

    const itemsHeader = worksheet.addRow([
      'Item No.',
      'Name',
      'Quantity',
      'UoM Code',
      'Unit Price',
      'Price Before Discount',
      'Discount %',
      'Discount',
      'Total (LC)',
      'Tax Code',
      'Tax Value',
      'Department',
      'Employee',
      'Site',
      'Cost Center Code',
      'Cost Center Name',
      'Warehouse',
      'Remarks',
      'Line Status',
      'Open Qty',
    ]);

    itemsHeader.eachCell((cell) => {
      cell.style = headerStyle;
    });

    // Items Data
    const validItems = modelData.items?.filter((item: any) => item.item_id);

    validItems?.forEach((item: any, index: number) => {
      const row = worksheet.addRow([
        // 1. Item No.
        item.item_no || '',
        // 2. Name
        item.item_name || '',
        // 3. Quantity
        item.quantity || '',
        // 4. UoM Code
        item.uom_name || item.uom_code || '',
        // 5. Unit Price
        item.unit_price || '',
        // 6. Price Before Discount
        item.sub_total || '',
        // 7. Discount %
        item.discount_percent || '',
        // 8. Discount
        item.discount || '',
        // 9. Total (LC)
        item.total || '',
        // 10. Tax Code
        item.tax_code || '',
        // 11. Tax Value
        item.tax_amount || '',
        // 12. Department
        modelData.owner?.department_id
          ? ` ${modelData.owner.department_id}`
          : '',
        // 13. Employee
        modelData.owner?.name || '',
        // 14. Site
        modelData.bp_project?.name || '',
        // 15. Cost Center Code
        item.cost_center_code || '',
        // 16. Cost Center Name
        item.cost_center_name || '',
        // 17. Warehouse
        item.warehouse_name || '',
        // 18. Remarks
        item.remarks || '',
        // 19. Line Status
        item.status === 1 ? 'Active' : 'Inactive',
        // 20. Open Qty
        item.remaining_qty || item.quantity || '',
      ]);

      // Apply cellStyle to ALL cells first
      row.eachCell((cell) => {
        cell.style = { ...cellStyle };
      });

      // Format number columns
      [3, 5, 6, 7, 8, 9, 11].forEach((colNum) => {
        const cell = row.getCell(colNum);
        const cellValue = cell.value;

        if (cellValue !== null && cellValue !== undefined && cellValue !== '') {
          const numValue = Number(cellValue);
          if (!isNaN(numValue)) {
            cell.numFmt = '#,##0.00';
            cell.style = {
              ...cellStyle,
              alignment: {
                horizontal: 'right' as const,
                vertical: 'middle' as const,
              },
            };
          }
        }
      });
    });

    // 4. Freight Charges
    if (modelData.freight_charges && modelData.freight_charges.length > 0) {
      worksheet.addRow([]);

      const freightTitleRow = worksheet.addRow(['Freight Charges']);
      freightTitleRow.height = 20;
      worksheet.mergeCells(
        `A${freightTitleRow.number}:E${freightTitleRow.number}`,
      );
      freightTitleRow.getCell(1).style = sectionTitleStyle;

      const freightHeader = worksheet.addRow([
        'Freight Name',
        'Tax Code',
        'Tax Rate',
        'Tax Amount',
        'Remarks',
      ]);

      freightHeader.eachCell((cell) => {
        cell.style = headerStyle;
      });

      // Freight Data
      modelData.freight_charges.forEach((freight: any, index: number) => {
        const row = worksheet.addRow([
          freight.freight_name || '',
          freight.tax_code || '',
          freight.tax_rate || '',
          freight.tax_amount || '',
          freight.remarks || '',
        ]);

        row.eachCell((cell) => {
          cell.style = { ...cellStyle };
        });

        // Format number columns
        [3, 4].forEach((colNum) => {
          const cell = row.getCell(colNum);
          const cellValue = cell.value;

          if (
            cellValue !== null &&
            cellValue !== undefined &&
            cellValue !== ''
          ) {
            const numValue = Number(cellValue);
            if (!isNaN(numValue)) {
              cell.numFmt = '#,##0.00';
              cell.style = {
                ...cellStyle,
                alignment: {
                  horizontal: 'right' as const,
                  vertical: 'middle' as const,
                },
              };
            }
          }
        });
      });
    }

    // 5. Summary Section with Remarks
    worksheet.addRow([]);

    const summaryTitleRow = worksheet.addRow(['Summary']);
    summaryTitleRow.height = 20;
    const freightLength = modelData.freight_charges?.length || 0;
    const mergeCols = freightLength > 0 ? 'T' : 'L'; // Adjust merge based on freight section
    worksheet.mergeCells(
      `A${summaryTitleRow.number}:${mergeCols}${summaryTitleRow.number}`,
    );
    summaryTitleRow.getCell(1).style = sectionTitleStyle;

    // Summary data including Remarks
    const summaryData = [
      ['Remarks', modelData.remarks || ''],
      ['Total Before Discount', modelData.sub_total || ''],
      ['Discount %', modelData.discount_percent || ''],
      ['Discount', modelData.discount || ''],
      ['Tax', modelData.tax || ''],
      ['Round Off', modelData.round_off || ''],
      ['Total', modelData.total || ''],
      ['Total Items', validItems?.length || 0],
      [
        'Total Quantity',
        validItems?.reduce(
          (sum: number, item: any) => sum + (Number(item.quantity) || 0),
          0,
        ) || 0,
      ],
      ['Total Freight Charges', modelData.freight_charges?.length || 0],
    ];

    // Calculate start row based on items and freight charges
    const validItemsLength = validItems?.length || 0;
    const freightRows = freightLength > 0 ? 3 + freightLength : 0;
    const startRow =
      itemsTitleRow.number + 3 + validItemsLength + freightRows + 2;

    // Add summary data
    summaryData.forEach(([label, value], index) => {
      const rowNum = startRow + index;

      if (label === 'Remarks') {
        // Remarks row - span across multiple columns
        worksheet.getCell(`A${rowNum}`).value = label;
        worksheet.getCell(`A${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };

        // Put remarks in column B and merge across multiple columns
        worksheet.getCell(`B${rowNum}`).value = value;
        const mergeEndCol = freightLength > 0 ? 'T' : 'L';
        worksheet.mergeCells(`B${rowNum}:${mergeEndCol}${rowNum}`);

        worksheet.getCell(`B${rowNum}`).style = {
          ...cellStyle,
          alignment: { wrapText: true, vertical: 'top' },
        };
      } else {
        // Other summary rows
        worksheet.getCell(`A${rowNum}`).value = label;
        worksheet.getCell(`B${rowNum}`).value = value;

        worksheet.getCell(`A${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };

        // Format number cells
        const cell = worksheet.getCell(`B${rowNum}`);
        const cellValue = cell.value;
        if (cellValue !== null && cellValue !== undefined && cellValue !== '') {
          const numValue = Number(cellValue);
          if (!isNaN(numValue)) {
            cell.numFmt = '#,##0.00';
            cell.style = {
              ...cellStyle,
              alignment: {
                horizontal: 'right' as const,
                vertical: 'middle' as const,
              },
            };
          } else {
            cell.style = cellStyle;
          }
        } else {
          cell.style = cellStyle;
        }

        // Highlight the "Total" row
        if (label === 'Total') {
          worksheet.getCell(`A${rowNum}`).style = {
            ...cellStyle,
            font: { bold: true, color: { argb: 'FFFFFFFF' } },
            fill: {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FF0070C0' },
            },
          };
          worksheet.getCell(`B${rowNum}`).style = {
            ...cellStyle,
            font: { bold: true, color: { argb: 'FFFFFFFF' } },
            fill: {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FF0070C0' },
            },
            numFmt: '#,##0.00',
            alignment: { horizontal: 'right' as const },
          };
        }
      }
    });

    // Set column widths for 20 item columns
    const columnWidths = [
      { width: 12 }, // Item No.
      { width: 25 }, // Name
      { width: 10 }, // Quantity
      { width: 10 }, // UoM Code
      { width: 12 }, // Unit Price
      { width: 20 }, // Price Before Discount
      { width: 12 }, // Discount %
      { width: 12 }, // Discount
      { width: 12 }, // Total (LC)
      { width: 12 }, // Tax Code
      { width: 12 }, // Tax Value
      { width: 15 }, // Department
      { width: 20 }, // Employee
      { width: 15 }, // Site
      { width: 15 }, // Cost Center Code
      { width: 20 }, // Cost Center Name
      { width: 20 }, // Warehouse
      { width: 25 }, // Remarks
      { width: 12 }, // Line Status
      { width: 10 }, // Open Qty
    ];

    worksheet.columns = columnWidths;

    // Adjust width for header info columns
    worksheet.getColumn(1).width = 15;
    worksheet.getColumn(2).width = 20;
    worksheet.getColumn(6).width = 15;
    worksheet.getColumn(7).width = 25;

    // Auto-fit rows for better visibility
    worksheet.eachRow((row, rowNumber) => {
      row.eachCell((cell) => {
        if (
          cell.value &&
          typeof cell.value === 'string' &&
          cell.value.length > 50
        ) {
          cell.alignment = { wrapText: true };
        }
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const data = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  }

  ////////////PURCHASE INVOICE/////////////
  async excelRecordPurchaseInvoice(
    modelData: any,
    page: string,
  ): Promise<void> {
    console.log('purchaseInvoiceModelData', modelData);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Purchase Invoice');

    // Styles
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16, color: { argb: 'FF000000' } },
      alignment: { horizontal: 'center' as const },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'f2f2f2' },
      },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      alignment: { horizontal: 'left' as const },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      font: { color: { argb: 'FF000000' } },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
      alignment: {
        horizontal: 'left' as const,
        vertical: 'middle' as const,
      },
    };

    const numberCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: {
        horizontal: 'right' as const,
        vertical: 'middle' as const,
      },
      numFmt: '#,##0.00',
    };

    // Helper function to format number cells safely
    const formatNumberCell = (
      cell: ExcelJS.Cell,
      style: Partial<ExcelJS.Style>,
    ) => {
      if (
        cell.value === null ||
        cell.value === undefined ||
        cell.value === ''
      ) {
        cell.style = cellStyle;
        return;
      }

      const num = Number(cell.value);
      if (!isNaN(num)) {
        cell.numFmt = '#,##0.00';
        cell.style = style;
      } else {
        cell.style = cellStyle;
      }
    };

    // Helper function to format date
    const formatDate = (dateString: string | null | undefined): string => {
      if (!dateString) return '';
      try {
        return new Date(dateString).toLocaleDateString();
      } catch (e) {
        return dateString;
      }
    };

    // 1. Main Title
    const titleRow = worksheet.addRow(['PURCHASE INVOICE']);
    titleRow.height = 25;
    worksheet.mergeCells('A1:T1');
    titleRow.getCell(1).style = titleStyle;

    // 3. Header Information
    const headerTitleRow = worksheet.addRow([
      'Invoice Information',
      '',
      '',
      '',
      '',
      '',
    ]);
    headerTitleRow.height = 20;
    worksheet.mergeCells(`A${headerTitleRow.number}:T${headerTitleRow.number}`);
    headerTitleRow.getCell(1).style = sectionTitleStyle;

    // Extract data from model
    const invoiceData = modelData.data || modelData;

    // Header Data - Organized in two columns
    const headerData = [
      ['Location', invoiceData.location_id || ''],
      ['Invoice No', invoiceData.invoice_no || ''],
      ['Supplier Code', invoiceData.vendor?.code || ''],
      ['Status', invoiceData.status || ''],
      ['Name', invoiceData.name || invoiceData.vendor?.name || ''],
      ['Document Date', formatDate(invoiceData.invoice_date)],
      ['Contact Person', invoiceData.vendor?.contactPersons?.[0]?.name || ''],
      ['Delivery Date', formatDate(invoiceData.delivery_date)],
      ['Supplier Ref No.', invoiceData.vendor_ref_no || ''],
      ['Transaction Type', invoiceData.transaction_type || ''],
      ['Payment Terms', invoiceData.payment_term_name || ''],
      ['Posting Date', formatDate(invoiceData.posting_date)],
      ['Due Date', formatDate(invoiceData.due_date)],
      ['Currency Type', invoiceData.currency_type || ''],
      ['Branch', invoiceData.branch_name || ''],
      [
        'Currency / Rate',
        invoiceData.currency_id ? ` ${invoiceData.currency_id}` : '',
      ],
      ['Exchange Rate', ''],
      ['Comments', invoiceData.narration || ''],
      ['Purchase Type', invoiceData.purchase_type || ''],
      ['MRS Ref', invoiceData.mrs_no || ''],
      ['Project Code', invoiceData.bp_project?.code || ''],
      ['MRS Date', formatDate(invoiceData.mrs_date)],
      ['Project Name', invoiceData.bp_project?.name || ''],
      ['Bill/Do No', invoiceData.bill_no || ''],
      ['Bill/Do Date', formatDate(invoiceData.bill_date)],
    ];

    // Add header data in two columns
    headerData.forEach(([label, value], index) => {
      const rowNum = (modelData.company ? 6 : 3) + Math.floor(index / 2);
      const colNum = index % 2 === 0 ? 1 : 11;

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).value =
        label;
      worksheet.getCell(
        `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
      ).value = value;

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).style =
        { ...cellStyle, font: { bold: true } };

      if (label === 'Comments') {
        worksheet.getCell(
          `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
        ).style = {
          ...cellStyle,
          alignment: { wrapText: true, vertical: 'top' },
        };
      } else {
        worksheet.getCell(
          `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
        ).style = cellStyle;
      }
    });

    // 4. Items Section
    worksheet.addRow([]);

    const itemsTitleRow = worksheet.addRow(['Items']);
    itemsTitleRow.height = 20;

    worksheet.mergeCells(`A${itemsTitleRow.number}:U${itemsTitleRow.number}`);
    itemsTitleRow.getCell(1).style = sectionTitleStyle;

    const itemsHeader = worksheet.addRow([
      'Item No.',
      'Name',
      'Quantity',
      'UoM Code',
      'Unit Price',
      'Price Before Discount',
      'Discount %',
      'Discount',
      'Total (LC)',
      'Tax Code',
      'Tax Value',
      'Warehouse',
      'Department',
      'Employee',
      'Site',
      'Cost Center Code',
      'Cost Center Name',
      'G/L Account',
      'Remarks',
      'Line Status',
      'Open Qty',
    ]);

    itemsHeader.eachCell((cell) => {
      cell.style = headerStyle;
    });

    // Items Data
    const validItems = invoiceData.items?.filter((item: any) => item.item_id);

    validItems?.forEach((item: any, index: number) => {
      const row = worksheet.addRow([
        // 1. Item No.
        item.item_no || '',
        // 2. Name
        item.item_name || '',
        // 3. Quantity
        item.quantity || '',
        // 4. UoM Code
        item.uom_code || '',
        // 5. Unit Price
        item.unit_price || '',
        // 6. Price Before Discount
        item.sub_total || '',
        // 7. Discount %
        item.discount_percent || '',
        // 8. Discount
        item.discount || '',
        // 9. Total (LC)
        item.total_after_discount || item.total || '',
        // 10. Tax Code
        item.tax_code || '',
        // 11. Tax Value
        item.tax_amount || '',
        // 12. Warehouse
        item.warehouse_name || '',
        // 13. Department
        item.cost_head_1_type === 'Cost Profit'
          ? item.cost_head_1_code
          : invoiceData.buyer?.department_id
            ? ` ${invoiceData.buyer.department_id}`
            : '',
        // 14. Employee
        invoiceData.buyer?.name || '',
        // 15. Site (using location)
        invoiceData.location_id || '',
        // 16. Cost Center Code
        item.cost_center_id ? `${item.cost_center_id}` : '',
        // 17. Cost Center Name
        [item.cost_head_1_code, item.cost_head_2_code, item.cost_head_3_code]
          .filter((code) => code && code.trim() !== '')
          .join(' / ') || '',
        // 18. G/L Account
        item.inventory_account_id ? `${item.inventory_account_id}` : '',
        // 19. Remarks
        item.remarks || '',
        // 20. Line Status
        item.status === 1 ? 'Active' : 'Inactive',
        // 21. Open Qty
        item.remaining_qty || '',
      ]);

      // Apply cellStyle to ALL cells first
      row.eachCell((cell) => {
        cell.style = { ...cellStyle };
      });

      // Apply number formatting to numeric columns
      [3, 5, 6, 7, 8, 9, 11, 21].forEach((colNum) => {
        const cell = row.getCell(colNum);
        const cellValue = cell.value;

        if (cellValue !== null && cellValue !== undefined && cellValue !== '') {
          const numValue = Number(cellValue);
          if (!isNaN(numValue)) {
            cell.numFmt = '#,##0.00';
            cell.style = {
              ...cellStyle,
              alignment: {
                horizontal: 'right' as const,
                vertical: 'middle' as const,
              },
            };
          }
        }
      });
    });

    // 5. Summary Section
    worksheet.addRow([]);

    const summaryTitleRow = worksheet.addRow(['Summary']);
    summaryTitleRow.height = 20;
    worksheet.mergeCells(
      `A${summaryTitleRow.number}:T${summaryTitleRow.number}`,
    );
    summaryTitleRow.getCell(1).style = sectionTitleStyle;

    // Summary data
    const summaryData = [
      ['Sub Total', invoiceData.sub_total || 0],
      ['Discount %', invoiceData.discount_percent || 0],
      ['Discount', invoiceData.discount || 0],
      ['Tax', invoiceData.tax || 0],
      ['Freight', invoiceData.freight || 0],
      ['Round Off', invoiceData.round_off || 0],
      ['Total', invoiceData.total || 0],
      ['Paid Amount', invoiceData.paid_amount || 0],
      ['Balance Amount', invoiceData.balance_amount || 0],
      ['Gross Amount', invoiceData.gross_amount || 0],
    ];

    const validItemsLength = validItems?.length || 0;
    const startRow = itemsTitleRow.number + 3 + validItemsLength + 2;

    // Add summary data
    summaryData.forEach(([label, value], index) => {
      const rowNum = startRow + index;

      worksheet.getCell(`A${rowNum}`).value = label;
      worksheet.getCell(`B${rowNum}`).value = value;

      worksheet.getCell(`A${rowNum}`).style = {
        ...cellStyle,
        font: { bold: true },
      };

      // Apply number formatting
      const cell = worksheet.getCell(`B${rowNum}`);
      const cellValue = cell.value;
      if (cellValue !== null && cellValue !== undefined && cellValue !== '') {
        const numValue = Number(cellValue);
        if (!isNaN(numValue)) {
          cell.numFmt = '#,##0.00';
          cell.style = {
            ...cellStyle,
            alignment: {
              horizontal: 'right' as const,
              vertical: 'middle' as const,
            },
          };
        }
      }
    });

    // 6. Remarks Section
    if (invoiceData.remarks) {
      const remarksRowNum = startRow + summaryData.length + 1;

      worksheet.getCell(`A${remarksRowNum}`).value = 'Additional Remarks';
      worksheet.getCell(`A${remarksRowNum}`).style = {
        ...cellStyle,
        font: { bold: true },
      };

      worksheet.getCell(`B${remarksRowNum}`).value = invoiceData.remarks;
      worksheet.mergeCells(`B${remarksRowNum}:T${remarksRowNum}`);
      worksheet.getCell(`B${remarksRowNum}`).style = {
        ...cellStyle,
        alignment: { wrapText: true, vertical: 'top' },
      };
    }

    // Set column widths
    const columnWidths = [
      12, // Item No.
      25, // Name
      10, // Quantity
      10, // UoM Code
      12, // Unit Price
      18, // Price Before Discount
      10, // Discount %
      12, // Discount
      12, // Total (LC)
      10, // Tax Code
      12, // Tax Value
      15, // Warehouse
      12, // Department
      15, // Employee
      10, // Site
      15, // Cost Center Code
      20, // Cost Center Name
      12, // G/L Account
      20, // Remarks
      12, // Line Status
      10, // Open Qty
    ];

    columnWidths.forEach((width, index) => {
      worksheet.getColumn(index + 1).width = width;
    });

    worksheet.getColumn(2).width = 30; // Name
    worksheet.getColumn(12).width = 20; // Warehouse
    worksheet.getColumn(17).width = 25; // Cost Center Name
    worksheet.getColumn(19).width = 25; // Remarks

    worksheet.eachRow((row, rowNumber) => {
      row.eachCell((cell) => {
        if (
          cell.value &&
          typeof cell.value === 'string' &&
          cell.value.length > 50
        ) {
          cell.alignment = { wrapText: true, vertical: 'top' };
        }
      });
    });

    // Generate and save Excel file
    const buffer = await workbook.xlsx.writeBuffer();
    const data = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  }

  //////Purchase Quotation/////
  // async excelRecordPurchaseCompareQuotation(modelData: any, page: string): Promise<void> {
  //   const workbook = new ExcelJS.Workbook();
  //   const worksheet = workbook.addWorksheet('Compare Quotation');

  //   console.log("modelDataPurchaseCompareQuotation", modelData);

  //   const titleStyle: Partial<ExcelJS.Style> = {
  //     font: { bold: true, size: 16 },
  //     alignment: { horizontal: 'center' }
  //   };

  //   const sectionTitleStyle: Partial<ExcelJS.Style> = {
  //     font: { bold: true, size: 12, color: { argb: '000000' } },
  //     fill: {
  //       type: 'pattern',
  //       pattern: 'solid',
  //       fgColor: { argb: 'FFD9D9D9' }
  //     },
  //     alignment: { horizontal: 'left' }
  //   };

  //   const vendorTitleStyle: Partial<ExcelJS.Style> = {
  //     font: { bold: true, size: 12 },
  //     fill: {
  //       type: 'pattern',
  //       pattern: 'solid',
  //       fgColor: { argb: 'FFD9D9D9' }
  //     },
  //     alignment: { horizontal: 'left' }
  //   };

  //   const headerStyle: Partial<ExcelJS.Style> = {
  //     font: { bold: true },
  //     fill: {
  //       type: 'pattern',
  //       pattern: 'solid',
  //       fgColor: { argb: 'FFD9D9D9' }
  //     },
  //     border: {
  //       top: { style: 'thin' },
  //       left: { style: 'thin' },
  //       bottom: { style: 'thin' },
  //       right: { style: 'thin' }
  //     }
  //   };

  //   const cellStyle: Partial<ExcelJS.Style> = {
  //     border: {
  //       top: { style: 'thin' },
  //       left: { style: 'thin' },
  //       bottom: { style: 'thin' },
  //       right: { style: 'thin' }
  //     }
  //   };

  //   const totalStyle: Partial<ExcelJS.Style> = {
  //     ...cellStyle,
  //     font: { bold: true }
  //   };

  //   const titleRow = worksheet.addRow(['COMPARE QUOTATION']);
  //   titleRow.height = 25;
  //   worksheet.mergeCells(`A1:F1`);
  //   titleRow.getCell(1).style = titleStyle;

  //   const headerTitleRow = worksheet.addRow(['Document Information']);
  //   headerTitleRow.height = 20;
  //   worksheet.mergeCells(`A${headerTitleRow.number}:F${headerTitleRow.number}`);
  //   headerTitleRow.getCell(1).style = sectionTitleStyle;

  //   worksheet.getCell('A3').value = 'Document No';
  //   worksheet.getCell('B3').value = modelData.comparequote_no || '';
  //   worksheet.getCell('A4').value = 'Enquiry No';
  //   worksheet.getCell('B4').value = modelData.enquiry?.enquiry_no || '';

  //   worksheet.getCell('E3').value = 'Date';
  //   worksheet.getCell('F3').value = modelData.compare_date || '';
  //   worksheet.getCell('E4').value = 'Status';
  //   worksheet.getCell('F4').value = modelData.status || '';

  //   for (let row = 3; row <= 4; row++) {
  //     for (let col = 1; col <= 6; col++) {
  //       const cell = worksheet.getCell(row, col);
  //       if (col === 1 || col === 5) {
  //         cell.style = { ...cellStyle, font: { bold: true } };
  //       } else {
  //         cell.style = cellStyle;
  //       }
  //     }
  //   }

  //   // 3.Vendor Section

  //   worksheet.addRow([]);

  //   // 1. VENDOR HEADERS
  //   const vendorHeaderRow = worksheet.addRow(['Enquiry / Supplier Details']);
  //   worksheet.mergeCells(`A${vendorHeaderRow.number}:C${vendorHeaderRow.number}`);
  //   vendorHeaderRow.getCell(1).style = vendorTitleStyle;

  //   const vendors = modelData.enquiryQuotation || [];
  //   const COLUMNS_PER_VENDOR = 5;

  //   vendors.forEach((vendor, index) => {
  //     const startCol = 4 + (index * COLUMNS_PER_VENDOR);
  //     const endCol = startCol + COLUMNS_PER_VENDOR - 1;

  //     worksheet.getCell(vendorHeaderRow.number, startCol).value = vendor.name || `Vendor ${index + 1}`;
  //     worksheet.mergeCells(
  //       `${String.fromCharCode(64 + startCol)}${vendorHeaderRow.number}:${String.fromCharCode(64 + endCol)}${vendorHeaderRow.number}`
  //     );
  //     worksheet.getCell(vendorHeaderRow.number, startCol).style = vendorTitleStyle;
  //   });

  //   // 2. PAYMENT TERMS ROW
  //   const paymentTermsRow = worksheet.addRow(['Payment Terms']);
  //   worksheet.mergeCells(`A${paymentTermsRow.number}:C${paymentTermsRow.number}`);
  //   paymentTermsRow.getCell(1).style = vendorTitleStyle;

  //   vendors.forEach((vendor, index) => {
  //     const startCol = 4 + (index * COLUMNS_PER_VENDOR);
  //     const endCol = startCol + COLUMNS_PER_VENDOR - 1;

  //     worksheet.getCell(paymentTermsRow.number, startCol).value = vendor.payment_term_name || 'N/A';
  //     worksheet.mergeCells(
  //       `${String.fromCharCode(64 + startCol)}${paymentTermsRow.number}:${String.fromCharCode(64 + endCol)}${paymentTermsRow.number}`
  //     );
  //     worksheet.getCell(paymentTermsRow.number, startCol).style = vendorTitleStyle;
  //   });

  //   // 4. ITEMS HEADER
  //   const headerItems = ['#', 'Item Code', 'Item Name'];
  //   vendors.forEach(() => {
  //     headerItems.push('UOM', 'Qty', 'Unit Price', 'Total', 'Select');
  //   });

  //   const itemsHeader = worksheet.addRow(headerItems);
  //   itemsHeader.eachCell(cell => {
  //     cell.style = headerStyle;
  //     cell.alignment = { vertical: 'middle', horizontal: 'center' };
  //   });

  //   // 5. ITEMS DATA
  //   const validItems = modelData.items || [];
  //   validItems.forEach((item, rowIndex) => {
  //     const rowData = [
  //       rowIndex + 1,
  //       item.item_no || item.item_code || '',
  //       item.item_name || ''
  //     ];

  //     // ADD VENDOR DATA
  //     vendors.forEach(vendor => {
  //       const vendorItem = vendor.items.find(vi => vi.item_id === item.item_id) || {};
  //       rowData.push(
  //         item.uom_name || 'N/A',
  //         vendorItem.quantity || item.quantity || 0,
  //         vendorItem.unit_price || 0,
  //         (vendorItem.unit_price || 0) * (vendorItem.quantity || item.quantity || 0),
  //         vendorItem.is_approved ? '●' : '○'
  //       );
  //     });

  //     const row = worksheet.addRow(rowData);

  //     vendors.forEach((_, vendorIndex) => {
  //       const baseCol = 4 + (vendorIndex * COLUMNS_PER_VENDOR);
  //       row.getCell(baseCol + 2).numFmt = '#,##0';
  //       row.getCell(baseCol + 3).numFmt = '#,##0.00';
  //       row.getCell(baseCol + 4).numFmt = '#,##0.00';
  //     });

  //     row.eachCell((cell, colNum) => {
  //       cell.style = cellStyle;
  //       if (colNum <= 3) cell.alignment = { vertical: 'middle', horizontal: 'center' };
  //     });
  //   });

  //   const startTotalsRow = worksheet.rowCount + 1;

  //   const vendorTotalColumns = vendors.map((_, index) => 7 + (index * 5)); // Total is always column 7, 12, 17, etc.

  //   // TOTAL ROW
  //   worksheet.getCell(`B${startTotalsRow}`).value = 'TOTAL';
  //   worksheet.getCell(`B${startTotalsRow}`).style = totalStyle;

  //   vendors.forEach((vendor, index) => {
  //     const totalCol = vendorTotalColumns[index];
  //     worksheet.getCell(startTotalsRow, totalCol).value = vendor.sub_total || 0;
  //     worksheet.getCell(startTotalsRow, totalCol).style = { ...totalStyle, numFmt: '#,##0.00' };
  //   });

  //   // VAT ROW
  //   worksheet.getCell(`B${startTotalsRow + 1}`).value = 'VAT (%):';
  //   worksheet.getCell(`B${startTotalsRow + 1}`).style = totalStyle;

  //   vendors.forEach((vendor, index) => {
  //     const totalCol = vendorTotalColumns[index];
  //     worksheet.getCell(startTotalsRow + 1, totalCol).value = vendor.tax || 0;
  //     worksheet.getCell(startTotalsRow + 1, totalCol).style = { ...totalStyle, numFmt: '#,##0.00' };
  //   });

  //   // AMOUNT ROW
  //   worksheet.getCell(`B${startTotalsRow + 2}`).value = 'AMOUNT';
  //   worksheet.getCell(`B${startTotalsRow + 2}`).style = totalStyle;

  //   vendors.forEach((vendor, index) => {
  //     const totalCol = vendorTotalColumns[index];
  //     worksheet.getCell(startTotalsRow + 2, totalCol).value = vendor.total || 0;
  //     worksheet.getCell(startTotalsRow + 2, totalCol).style = { ...totalStyle, numFmt: '#,##0.00' };
  //   });

  //   // DELIVERY ROW
  //   worksheet.getCell(`B${startTotalsRow + 3}`).value = 'Delivery';
  //   worksheet.getCell(`B${startTotalsRow + 3}`).style = totalStyle;

  //   vendors.forEach((vendor, index) => {
  //     const totalCol = vendorTotalColumns[index];
  //     const deliveryValue = vendor.delivery_period ? `${vendor.delivery_period} Days` : 'N/A';
  //     worksheet.getCell(startTotalsRow + 3, totalCol).value = deliveryValue;
  //     worksheet.getCell(startTotalsRow + 3, totalCol).style = {
  //       ...totalStyle,
  //       alignment: { horizontal: 'right' }
  //     };
  //   });
  //   // COLUMN WIDTHS
  //   worksheet.columns = [
  //     { width: 6 },
  //     { width: 12 },
  //     { width: 30 },
  //     ...Array(vendors.length * COLUMNS_PER_VENDOR).fill(0).map((_, i) => ({
  //       width: [8, 8, 12, 12, 8][i % COLUMNS_PER_VENDOR]
  //     }))
  //   ];

  //   // Comments Section
  //   worksheet.addRow([]);
  //   const commentsRow = worksheet.rowCount + 1;

  //   worksheet.getCell(`A${commentsRow}`).value = 'Comments:';
  //   worksheet.getCell(`A${commentsRow}`).style = {
  //     ...cellStyle,
  //     font: { bold: true },
  //     border: {
  //       top: { style: 'thin' },
  //       left: { style: 'thin' },
  //       bottom: { style: 'thin' },
  //       right: { style: 'thin' }
  //     }
  //   };

  //   worksheet.mergeCells(`B${commentsRow}:H${commentsRow}`);

  //   const commentCell = worksheet.getCell(`B${commentsRow}`);
  //   commentCell.value = modelData.remarks || '';
  //   commentCell.style = {
  //     ...cellStyle,
  //     alignment: {
  //       vertical: 'top',
  //       wrapText: true
  //     }
  //   };

  //   for (let col = 2; col <= 8; col++) {
  //     const cell = worksheet.getCell(commentsRow, col);
  //     cell.border = {
  //       top: { style: 'thin' },
  //       left: { style: 'thin' },
  //       bottom: { style: 'thin' },
  //       right: { style: 'thin' }
  //     };
  //   }

  //   // Approval Section
  //   const approvalRow = worksheet.rowCount + 2;
  //   worksheet.getCell(`A${approvalRow}`).value = 'Requested By:';
  //   worksheet.getCell(`B${approvalRow}`).value = 'Purchased By:';
  //   worksheet.getCell(`C${approvalRow}`).value = 'Operation Manager:';
  //   worksheet.getCell(`D${approvalRow}`).value = 'GM:';
  //   worksheet.getCell(`E${approvalRow}`).value = 'Director:';

  //   for (let col = 1; col <= 5; col++) {
  //     worksheet.getCell(approvalRow, col).style = { ...cellStyle, font: { bold: true } };
  //   }

  //   worksheet.columns = [
  //     { width: 30 },  // Item Name
  //     { width: 10 },  // UOM
  //     { width: 8 },   // Qty
  //     { width: 12 },  // Unit Price
  //     { width: 12 },  // Total
  //     { width: 8 }    // Select
  //   ];

  //   const buffer = await workbook.xlsx.writeBuffer();
  //   const data = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  //   FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  // }

  ////////////PURCHASE COMPARE QUOTATION/////////////
  async excelRecordPurchaseCompareQuotation(
    modelData: any,
    page: string,
  ): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Compare Quotation');

    console.log('modelDataPurchaseCompareQuotation', modelData);

    // Styles
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16 },
      alignment: { horizontal: 'center', vertical: 'middle' },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: '000000' } },
      fill: {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD9D9D9' },
      },
      alignment: { horizontal: 'left', vertical: 'middle' },
      border: {
        top: { style: 'thin', color: { argb: 'FF000000' } },
        left: { style: 'thin', color: { argb: 'FF000000' } },
        bottom: { style: 'thin', color: { argb: 'FF000000' } },
        right: { style: 'thin', color: { argb: 'FF000000' } },
      },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true },
      fill: {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD9D9D9' },
      },
      alignment: { vertical: 'middle', horizontal: 'center' },
      border: {
        top: { style: 'thin', color: { argb: 'FF000000' } },
        left: { style: 'thin', color: { argb: 'FF000000' } },
        bottom: { style: 'thin', color: { argb: 'FF000000' } },
        right: { style: 'thin', color: { argb: 'FF000000' } },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      alignment: { vertical: 'middle' },
      border: {
        top: { style: 'thin', color: { argb: 'FF000000' } },
        left: { style: 'thin', color: { argb: 'FF000000' } },
        bottom: { style: 'thin', color: { argb: 'FF000000' } },
        right: { style: 'thin', color: { argb: 'FF000000' } },
      },
    };

    const boldCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      font: { bold: true },
    };

    const rightAlignedCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: { horizontal: 'right', vertical: 'middle' },
    };

    const centerAlignedCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: { horizontal: 'center', vertical: 'middle' },
    };

    const leftAlignedCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: { horizontal: 'left', vertical: 'middle' },
    };

    // Get vendors and items data
    const vendors = modelData.enquiryQuotation || [];
    const validItems = modelData.items || [];
    const actualVendors = vendors.filter((v) => v).length;
    const vendorsPerRow = Math.min(actualVendors, 3); // Max 3 vendors

    // Calculate dynamic total columns based on actual vendors
    // 3 fixed columns (#, Item Code, Item Name) + (vendors * 6 columns each)
    const dynamicTotalColumns = 3 + vendorsPerRow * 6;

    // 1. MAIN TITLE
    const titleRow = worksheet.addRow(['COMPARE QUOTATION']);
    titleRow.height = 25;
    const titleEndCol = Math.min(7, dynamicTotalColumns); // Merge up to column G or less
    const titleEndLetter = String.fromCharCode(64 + titleEndCol);
    worksheet.mergeCells(`A1:${titleEndLetter}1`);
    titleRow.getCell(1).style = titleStyle;

    // 2. DOCUMENT INFORMATION
    const headerTitleRow = worksheet.addRow([]);
    headerTitleRow.getCell(1).value = 'Document Informations';
    headerTitleRow.getCell(1).style = sectionTitleStyle;

    // Fill remaining cells in row with style but no text
    for (let col = 2; col <= 5; col++) {
      headerTitleRow.getCell(col).style = sectionTitleStyle;
    }
    for (let col = 6; col <= dynamicTotalColumns; col++) {
      headerTitleRow.getCell(col).style = {};
    }

    // Document details - Row 3
    const docRow3 = worksheet.addRow([]);
    docRow3.getCell(1).value = 'Document No';
    docRow3.getCell(1).style = boldCellStyle;
    docRow3.getCell(2).value = modelData.comparequote_no || '';
    docRow3.getCell(2).style = cellStyle;
    docRow3.getCell(3).style = cellStyle;
    docRow3.getCell(4).value = 'Date';
    docRow3.getCell(4).style = boldCellStyle;
    docRow3.getCell(5).value = modelData.compare_date
      ? new Date(modelData.compare_date).toLocaleDateString()
      : '';
    docRow3.getCell(5).style = cellStyle;
    for (let col = 6; col <= dynamicTotalColumns; col++) {
      docRow3.getCell(col).style = {};
    }

    // Document details - Row 4
    const docRow4 = worksheet.addRow([]);
    docRow4.getCell(1).value = 'Enquiry No';
    docRow4.getCell(1).style = boldCellStyle;
    docRow4.getCell(2).value = modelData.enquiry?.enquiry_no || '';
    docRow4.getCell(2).style = cellStyle;
    docRow4.getCell(3).style = cellStyle;
    docRow4.getCell(4).value = 'Status';
    docRow4.getCell(4).style = boldCellStyle;
    docRow4.getCell(5).value = modelData.status || '';
    docRow4.getCell(5).style = cellStyle;
    for (let col = 6; col <= dynamicTotalColumns; col++) {
      docRow4.getCell(col).style = {};
    }

    // Empty row - NO borders at all
    const emptyRow = worksheet.addRow([]);
    for (let col = 1; col <= dynamicTotalColumns; col++) {
      emptyRow.getCell(col).style = {};
    }

    // 4. VENDOR HEADER ROW
    const vendorHeaderRow = worksheet.addRow([]);
    vendorHeaderRow.height = 20;

    const vendorMergedHeaderStyle: Partial<ExcelJS.Style> = {
      font: { bold: true },
      alignment: {
        horizontal: 'center' as const,
        vertical: 'middle' as const,
      },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' as const, color: { argb: 'FF000000' } },
        left: { style: 'thin' as const, color: { argb: 'FF000000' } },
        bottom: { style: 'thin' as const, color: { argb: 'FF000000' } },
        right: { style: 'thin' as const, color: { argb: 'FF000000' } },
      },
    };

    // Merge A-C columns for "Enquiry / Supplier Details"
    worksheet.mergeCells(
      `A${vendorHeaderRow.number}:C${vendorHeaderRow.number}`,
    );
    vendorHeaderRow.getCell(1).value = 'Enquiry / Supplier Details';

    // Apply the style to ALL cells in the merge range
    for (let col = 1; col <= 3; col++) {
      vendorHeaderRow.getCell(col).style = vendorMergedHeaderStyle;
    }

    // Vendor header style with light gray background
    const vendorHeaderStyle: Partial<ExcelJS.Style> = {
      font: { bold: true },
      alignment: { vertical: 'middle', horizontal: 'center' },
      fill: {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD9D9D9' }, // Light gray
      },
      border: {
        top: { style: 'thin', color: { argb: 'FF000000' } },
        left: { style: 'thin', color: { argb: 'FF000000' } },
        bottom: { style: 'thin', color: { argb: 'FF000000' } },
        right: { style: 'thin', color: { argb: 'FF000000' } },
      },
    };

    // Apply vendor headers based on actual vendors
    for (let i = 0; i < vendorsPerRow; i++) {
      const vendor = vendors[i];
      const startCol = 4 + i * 6; // Each vendor gets 6 columns
      const endCol = startCol + 5; // 6 columns per vendor (0-5)

      // Merge cells for this vendor
      const startLetter = String.fromCharCode(64 + startCol);
      const endLetter = String.fromCharCode(64 + endCol);
      worksheet.mergeCells(
        `${startLetter}${vendorHeaderRow.number}:${endLetter}${vendorHeaderRow.number}`,
      );

      vendorHeaderRow.getCell(startCol).value =
        vendor?.name || `Vendor ${i + 1}`;

      // Apply style to all cells in this vendor's range
      for (let col = startCol; col <= endCol; col++) {
        vendorHeaderRow.getCell(col).style = vendorHeaderStyle;
      }
    }

    // Fill remaining empty cells with borders but no background
    const lastVendorEndCol = 3 + vendorsPerRow * 6;
    for (let col = lastVendorEndCol + 1; col <= dynamicTotalColumns; col++) {
      vendorHeaderRow.getCell(col).style = boldCellStyle;
    }
    // 5. ITEMS HEADER ROW
    const headerItems = ['#', 'Item Code', 'Item Name'];

    // Add vendor columns - ALL vendors have the same 6 columns (Select first, Total last)
    for (let i = 0; i < vendorsPerRow; i++) {
      headerItems.push(
        'Select',
        'UOM',
        'Qty',
        'Currency',
        'Unit Price',
        'Total',
      );
    }

    const itemsHeader = worksheet.addRow(headerItems);
    itemsHeader.height = 20;

    // Apply header style to all cells
    for (let col = 1; col <= dynamicTotalColumns; col++) {
      itemsHeader.getCell(col).style = headerStyle;
    }

    // 6. ITEMS DATA ROWS
    validItems.forEach((item, rowIndex) => {
      const row = worksheet.addRow([]);
      row.height = 20;

      // Row number
      row.getCell(1).value = rowIndex + 1;
      row.getCell(1).style = centerAlignedCellStyle;

      // Item Code
      row.getCell(2).value = item.item_no || item.item_code || '';
      row.getCell(2).style = centerAlignedCellStyle;

      // Item Name
      row.getCell(3).value = item.item_name || '';
      row.getCell(3).style = leftAlignedCellStyle;

      // Process each vendor
      for (let vendorIndex = 0; vendorIndex < vendorsPerRow; vendorIndex++) {
        const vendor = vendors[vendorIndex];
        const startCol = 4 + vendorIndex * 6; // Each vendor gets 6 columns

        if (vendor) {
          const vendorItem =
            vendor.items?.find((vi) => vi.item_id === item.item_id) || {};

          // NEW ORDER: Select (Column 0 offset - first)
          row.getCell(startCol).value = vendorItem.is_approved ? '●' : '○';
          row.getCell(startCol).style = {
            ...centerAlignedCellStyle,
            border: cellStyle.border,
          };

          // UOM (Column 1 offset - second)
          row.getCell(startCol + 1).value = item.uom_name || 'Nos';
          row.getCell(startCol + 1).style = {
            ...centerAlignedCellStyle,
            border: cellStyle.border,
          };

          // Qty (Column 2 offset - third)
          row.getCell(startCol + 2).value =
            vendorItem.quantity || item.quantity || 0;
          row.getCell(startCol + 2).style = {
            ...rightAlignedCellStyle,
            border: cellStyle.border,
          };
          row.getCell(startCol + 2).numFmt = '#,##0';

          // Currency (Column 3 offset - fourth)
          const currency =
            vendorIndex === 0 ? 'AED' : vendorIndex === 1 ? 'USD' : 'OMR';
          row.getCell(startCol + 3).value = vendor.currency_code || currency;
          row.getCell(startCol + 3).style = {
            ...centerAlignedCellStyle,
            border: cellStyle.border,
          };

          // Unit Price (Column 4 offset - fifth)
          row.getCell(startCol + 4).value = vendorItem.unit_price || 0;
          row.getCell(startCol + 4).style = {
            ...rightAlignedCellStyle,
            border: cellStyle.border,
          };
          row.getCell(startCol + 4).numFmt = '#,##0.000';

          // Total (Column 5 offset - sixth/last)
          const total =
            (vendorItem.unit_price || 0) *
            (vendorItem.quantity || item.quantity || 0);
          row.getCell(startCol + 5).value = total;
          row.getCell(startCol + 5).style = {
            ...rightAlignedCellStyle,
            border: cellStyle.border,
          };
          row.getCell(startCol + 5).numFmt = '#,##0.000';
        } else {
          // Fill with empty values if vendor doesn't exist
          for (let colOffset = 0; colOffset < 6; colOffset++) {
            row.getCell(startCol + colOffset).style = cellStyle;
          }
        }
      }

      // Fill any remaining cells with borders but no value
      for (let col = 1; col <= dynamicTotalColumns; col++) {
        if (!row.getCell(col).value && !row.getCell(col).style) {
          row.getCell(col).style = cellStyle;
        }
      }
    });

    // 7. SUMMARY ROWS
    let currentRow = worksheet.rowCount + 1;

    // Helper function to add summary row with merged label cells
    const addSummaryRow = (label: string, values: number[]) => {
      const row = worksheet.addRow([]);
      row.height = 20;

      // Label in merged cells A-C (3 columns)
      row.getCell(1).value = label;
      worksheet.mergeCells(`A${row.number}:C${row.number}`);
      row.getCell(1).style = {
        ...boldCellStyle,
        alignment: { horizontal: 'center', vertical: 'middle' },
      };

      // Ensure merged cells B and C also have borders
      row.getCell(2).style = boldCellStyle;
      row.getCell(3).style = boldCellStyle;

      // IMPORTANT: Total column is now startCol + 5 (6th column in vendor's 6-column set)

      for (let i = 0; i < vendorsPerRow; i++) {
        const totalCol = 4 + i * 6 + 5; // startCol + 5 (changed from +4)

        if (values[i] !== undefined) {
          row.getCell(totalCol).value = values[i];
          row.getCell(totalCol).style = {
            ...rightAlignedCellStyle,
            font: { bold: true },
          };
          row.getCell(totalCol).numFmt = '#,##0.000';
        } else {
          // If no value, still apply border style
          row.getCell(totalCol).style = rightAlignedCellStyle;
        }
      }

      // Fill remaining cells with borders
      for (let col = 1; col <= dynamicTotalColumns; col++) {
        if (!row.getCell(col).style) {
          row.getCell(col).style = cellStyle;
        }
      }

      return row;
    };

    // TOTAL VALUE (DOCUMENT CURRENCY)
    const vendorTotals = vendors.map((v) => v.gross_amount || v.total || 0);
    addSummaryRow('TOTAL VALUE (DOCUMENT CURRENCY)', vendorTotals);
    currentRow++;

    // Transportation/Freight (OMR)
    const freightValues = vendors.map((v) => v.transportation_charges || 0);
    addSummaryRow('Transportation/Freight (OMR)', freightValues);
    currentRow++;

    // Other Expenses (OMR)
    const otherExpenses = vendors.map((v) => v.other_charges || 0);
    addSummaryRow('Other Expenses (OMR)', otherExpenses);
    currentRow++;

    // TOTAL VALUE (OMR)
    const omrValues = vendors.map((v) => v.total || 0);
    addSummaryRow('TOTAL VALUE (OMR)', omrValues);

    // 8. VENDOR SPECIFIC ROWS - NO CHANGE NEEDED HERE
    const addVendorSpecificRow = (
      label: string,
      getValue: (vendor: any) => string,
    ) => {
      const row = worksheet.addRow([]);
      row.height = 20;

      // Label in merged cells A-C (3 columns)
      row.getCell(1).value = label;
      worksheet.mergeCells(`A${row.number}:C${row.number}`);
      row.getCell(1).style = {
        ...boldCellStyle,
        alignment: { horizontal: 'center', vertical: 'middle' },
      };

      // Ensure merged cells B and C also have borders
      row.getCell(2).style = boldCellStyle;
      row.getCell(3).style = boldCellStyle;

      // Add vendor values
      for (let i = 0; i < vendorsPerRow; i++) {
        const vendor = vendors[i];
        const startCol = 4 + i * 6;
        const endCol = startCol + 5;

        // Merge cells for this vendor
        const startLetter = String.fromCharCode(64 + startCol);
        const endLetter = String.fromCharCode(64 + endCol);
        worksheet.mergeCells(
          `${startLetter}${row.number}:${endLetter}${row.number}`,
        );

        const value = vendor ? getValue(vendor) : '';
        row.getCell(startCol).value = value;

        // Apply style to ALL cells in the merged area
        for (let col = startCol; col <= endCol; col++) {
          row.getCell(col).style = {
            ...boldCellStyle,
            alignment: {
              horizontal: value ? 'left' : 'center',
              vertical: 'middle',
            },
          };
        }
      }

      // Fill remaining cells with borders
      for (let col = 1; col <= dynamicTotalColumns; col++) {
        if (!row.getCell(col).value && !row.getCell(col).style) {
          row.getCell(col).style = cellStyle;
        }
      }

      return row;
    };
    // VAT Applicability
    addVendorSpecificRow('VAT Applicability', (vendor) =>
      vendor.tax_applicable ? `Yes (${vendor.tax || 0})` : 'No',
    );

    // Inco Terms
    addVendorSpecificRow('Inco Terms', (vendor) => vendor.inco_terms || '');

    // Payment Terms
    addVendorSpecificRow(
      'Payment Terms',
      (vendor) => vendor.payment_term_name || '',
    );
    // Delivery Period(Days)
    addVendorSpecificRow(
      'Delivery Period(Days)',
      (vendor) => vendor.delivery_period || '',
    );

    // Make/Brand (multi-line)
    // const makeBrandRow = worksheet.addRow([]);
    // makeBrandRow.height = 40;

    // Label in merged cells A-C (3 columns)
    // makeBrandRow.getCell(1).value = 'Make/ Brand';
    // worksheet.mergeCells(`A${makeBrandRow.number}:C${makeBrandRow.number}`);
    // makeBrandRow.getCell(1).style = {
    //   ...boldCellStyle,
    //   alignment: { horizontal: 'center', vertical: 'middle' }
    // };

    // // Ensure merged cells B and C also have borders
    // makeBrandRow.getCell(2).style = boldCellStyle;
    // makeBrandRow.getCell(3).style = boldCellStyle;

    // // Add vendor make/brand values
    // for (let i = 0; i < vendorsPerRow; i++) {
    //   const vendor = vendors[i];
    //   const startCol = 4 + (i * 6);
    //   const endCol = startCol + 5;

    //   const startLetter = String.fromCharCode(64 + startCol);
    //   const endLetter = String.fromCharCode(64 + endCol);
    //   worksheet.mergeCells(`${startLetter}${makeBrandRow.number}:${endLetter}${makeBrandRow.number}`);

    //   const brandText = vendor?.make_brand || '';
    //   makeBrandRow.getCell(startCol).value = brandText;
    //   makeBrandRow.getCell(startCol).style = {
    //     ...boldCellStyle,
    //     alignment: { wrapText: true, vertical: 'top', horizontal: 'left' }
    //   };

    //   // Apply style to all cells in the merged area
    //   for (let col = startCol; col <= endCol; col++) {
    //     makeBrandRow.getCell(col).style = {
    //       ...boldCellStyle,
    //       alignment: { wrapText: true, vertical: 'top', horizontal: 'left' }
    //     };
    //   }
    // }

    // // Fill remaining cells with borders for make/brand row
    // for (let col = 1; col <= dynamicTotalColumns; col++) {
    //   if (!makeBrandRow.getCell(col).value && !makeBrandRow.getCell(col).style) {
    //     makeBrandRow.getCell(col).style = cellStyle;
    //   }
    // }
    // 9. COMMENTS SECTION
    for (let i = 0; i < 3; i++) {
      const spacingRow = worksheet.addRow([]);
      for (let col = 1; col <= dynamicTotalColumns; col++) {
        spacingRow.getCell(col).style = {};
      }
    }
    const commentsRow = worksheet.addRow([]);
    commentsRow.height = 60;
    commentsRow.getCell(1).value = 'Comments:';
    commentsRow.getCell(1).style = boldCellStyle;

    // Calculate end column for comments (B to I = columns 2 to 9)
    const commentsStartCol = 2; // Column B
    const commentsEndCol = Math.min(9, dynamicTotalColumns);
    const commentsEndLetter = String.fromCharCode(64 + commentsEndCol);

    // Merge comment value cells from B to I
    worksheet.mergeCells(
      `B${commentsRow.number}:${commentsEndLetter}${commentsRow.number}`,
    );
    commentsRow.getCell(2).value =
      modelData.remarks || modelData.narration || '';
    commentsRow.getCell(2).style = {
      ...cellStyle,
      alignment: { wrapText: true, vertical: 'top', horizontal: 'left' },
    };

    // Apply borders to all cells in the merged comment area
    for (let col = commentsStartCol; col <= commentsEndCol; col++) {
      commentsRow.getCell(col).style = {
        ...cellStyle,
        alignment: { wrapText: true, vertical: 'top', horizontal: 'left' },
      };
    }

    // 10. SIGNATURE SECTION
    // Add spacing with empty rows (no borders)
    const sigSpacingRow1 = worksheet.addRow([]);
    for (let col = 1; col <= 12; col++) {
      sigSpacingRow1.getCell(col).style = {};
    }
    const signatureRow = worksheet.addRow([]);
    signatureRow.height = 20;

    // Requested By (A-C merged)
    signatureRow.getCell(1).value = 'Requested By:';
    worksheet.mergeCells(`A${signatureRow.number}:C${signatureRow.number}`);
    // Apply style to ALL cells in the merged range
    for (let col = 1; col <= 3; col++) {
      signatureRow.getCell(col).style = {
        ...boldCellStyle,
        alignment: { horizontal: 'center', vertical: 'middle' },
      };
    }

    // Prepared By (D-F merged)
    signatureRow.getCell(4).value = 'Prepared By:';
    worksheet.mergeCells(`D${signatureRow.number}:F${signatureRow.number}`);
    // Apply style to ALL cells in the merged range
    for (let col = 4; col <= 6; col++) {
      signatureRow.getCell(col).style = {
        ...boldCellStyle,
        alignment: { horizontal: 'center', vertical: 'middle' },
      };
    }

    // Verified By (G-I merged)
    signatureRow.getCell(7).value = 'Verified By:';
    worksheet.mergeCells(`G${signatureRow.number}:I${signatureRow.number}`);
    // Apply style to ALL cells in the merged range
    for (let col = 7; col <= 9; col++) {
      signatureRow.getCell(col).style = {
        ...boldCellStyle,
        alignment: { horizontal: 'center', vertical: 'middle' },
      };
    }

    // Approved By (J-L merged)
    signatureRow.getCell(10).value = 'Approved By:';
    worksheet.mergeCells(`J${signatureRow.number}:L${signatureRow.number}`);
    // Apply style to ALL cells in the merged range
    for (let col = 10; col <= 12; col++) {
      signatureRow.getCell(col).style = {
        ...boldCellStyle,
        alignment: { horizontal: 'center', vertical: 'middle' },
      };
    }

    // Add ONLY ONE signature line - immediately after labels, NO GAP
    const sigLineRow = worksheet.addRow([]);
    sigLineRow.height = 20;

    // Requested By area (A-C merged)
    worksheet.mergeCells(`A${sigLineRow.number}:C${sigLineRow.number}`);
    for (let col = 1; col <= 3; col++) {
      sigLineRow.getCell(col).style = cellStyle;
    }

    // Prepared By area (D-F merged)
    worksheet.mergeCells(`D${sigLineRow.number}:F${sigLineRow.number}`);
    for (let col = 4; col <= 6; col++) {
      sigLineRow.getCell(col).style = cellStyle;
    }

    // Verified By area (G-I merged)
    worksheet.mergeCells(`G${sigLineRow.number}:I${sigLineRow.number}`);
    for (let col = 7; col <= 9; col++) {
      sigLineRow.getCell(col).style = cellStyle;
    }

    // Approved By area (J-L merged)
    worksheet.mergeCells(`J${sigLineRow.number}:L${sigLineRow.number}`);
    for (let col = 10; col <= 12; col++) {
      sigLineRow.getCell(col).style = cellStyle;
    }

    // Add names to the single signature line
    // Requested By - combine first_name and last_name
    if (modelData.requestedBy) {
      const requestedName =
        `${modelData.requestedBy.first_name || ''} ${modelData.requestedBy.last_name || ''}`.trim();
      sigLineRow.getCell(1).value = requestedName;
    }

    // Prepared By - combine first_name and last_name
    if (modelData.preferedBy) {
      const preparedName =
        `${modelData.preferedBy.first_name || ''} ${modelData.preferedBy.last_name || ''}`.trim();
      sigLineRow.getCell(4).value = preparedName;
    }

    // Verified By - combine first_name and last_name
    if (modelData.verifiedBy) {
      const verifiedName =
        `${modelData.verifiedBy.first_name || ''} ${modelData.verifiedBy.last_name || ''}`.trim();
      sigLineRow.getCell(7).value = verifiedName;
    }

    // Approved By - combine first_name and last_name
    if (modelData.approvedBy) {
      const approvedName =
        `${modelData.approvedBy.first_name || ''} ${modelData.approvedBy.last_name || ''}`.trim();
      sigLineRow.getCell(10).value = approvedName;
    }

    // Update last data row to include signature section
    // lastDataRow = worksheet.rowCount;
    // 11. COLUMN WIDTHS
    const columnWidths = [];

    // Fixed columns
    columnWidths.push({ width: 6 }); // A: #
    columnWidths.push({ width: 12 }); // B: Item Code
    columnWidths.push({ width: 25 }); // C: Item Name

    // Vendor columns (6 columns per vendor)
    for (let i = 0; i < vendorsPerRow; i++) {
      columnWidths.push({ width: 8 }); // UOM
      columnWidths.push({ width: 8 }); // Qty
      columnWidths.push({ width: 10 }); // Currency
      columnWidths.push({ width: 12 }); // Unit Price
      columnWidths.push({ width: 12 }); // Total
      columnWidths.push({ width: 8 }); // Select
    }

    worksheet.columns = columnWidths;

    // Generate and save Excel file
    const buffer = await workbook.xlsx.writeBuffer();
    const data = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  }

  //////Job Transmittal Excel
  async excelRecordJobTransmittal(modelData: any, page: string): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Job Transmittal');

    // Styles
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16, color: { argb: 'FF000000' } },
      alignment: { horizontal: 'center' as const },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'f2f2f2' },
      },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      alignment: { horizontal: 'left' as const },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      font: { color: { argb: 'FF000000' } },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
      alignment: {
        horizontal: 'left' as const,
        vertical: 'middle' as const,
      },
    };

    const commentStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: { vertical: 'top', wrapText: true },
    };

    // 1. Main Title
    const titleRow = worksheet.addRow(['JOB TRANSMITTAL SHEET']);
    titleRow.height = 25;
    worksheet.mergeCells('A1:F1');
    titleRow.getCell(1).style = titleStyle;

    // 2. Header Information Section
    const headerTitleRow = worksheet.addRow(['Header Information']);
    headerTitleRow.height = 20;
    worksheet.mergeCells(`A${headerTitleRow.number}:F${headerTitleRow.number}`);
    headerTitleRow.getCell(1).style = sectionTitleStyle;

    // Left Header Data (Columns A-B)
    const leftHeaderData = [
      ['JTS No', modelData.jts_no || ''],
      ['Document Date', modelData.document_date || ''],
      ['Job Code', modelData.job_code || ''],
      ['Job Name', modelData.job_name || ''],
      ['Client', modelData.client_name || ''],
      ['Main Contractor', modelData.main_contractor_name || ''],
    ];

    leftHeaderData.forEach(([label, value], index) => {
      const rowNum = 3 + index;
      worksheet.getCell(`A${rowNum}`).value = label;
      worksheet.getCell(`B${rowNum}`).value = value;

      worksheet.getCell(`A${rowNum}`).style = {
        ...cellStyle,
        font: { bold: true },
      };
      worksheet.getCell(`B${rowNum}`).style = cellStyle;
    });

    // Right Header Data (Columns D-E)
    const rightHeaderData = [
      ['Contract Ref', modelData.contract_ref || ''],
      ['Contract Value', modelData.contract_value || ''],
      ['Start Date', modelData.start_date || ''],
      ['End Date', modelData.end_date || ''],
      ['Duration (Months)', modelData.contract_duration || ''],
      ['Consultant', modelData.consultant?.name || ''],
    ];

    rightHeaderData.forEach(([label, value], index) => {
      const rowNum = 3 + index;
      worksheet.getCell(`E${rowNum}`).value = label;
      worksheet.getCell(`F${rowNum}`).value = value;

      worksheet.getCell(`E${rowNum}`).style = {
        ...cellStyle,
        font: { bold: true },
        alignment: { horizontal: 'left' },
      };
      worksheet.getCell(`F${rowNum}`).style = {
        ...cellStyle,
        alignment: { horizontal: 'left' },
      };
    });

    // 3. Job Details Section
    worksheet.addRow([]);

    const jobDetailsTitleRow = worksheet.addRow(['Job Details']);
    jobDetailsTitleRow.height = 20;
    worksheet.mergeCells(
      `A${jobDetailsTitleRow.number}:F${jobDetailsTitleRow.number}`,
    );
    jobDetailsTitleRow.getCell(1).style = sectionTitleStyle;

    const jobDetailsHeader = worksheet.addRow([
      'No',
      'Division',
      'Department',
      'Contract Value',
      'Estimate Value',
      'Remarks',
    ]);

    jobDetailsHeader.eachCell((cell) => {
      cell.style = headerStyle;
    });

    // Job Details Data
    const validJobDetails = modelData.job_details?.filter(
      (detail: any) => detail.id,
    );

    validJobDetails?.forEach((detail: any, index: number) => {
      const row = worksheet.addRow([
        index + 1,
        detail.division_name || '',
        '',
        detail.contract_value || '',
        detail.estimate_value || '',
        detail.remarks || '',
      ]);

      [4, 5].forEach((colNum) => {
        if (row.getCell(colNum).value) {
          row.getCell(colNum).numFmt = '#,##0.00';
        }
      });

      row.eachCell((cell) => {
        cell.style = cellStyle;
      });
    });

    // 4. Terms & Conditions Section
    const termsRow =
      (validJobDetails?.length || 0) + jobDetailsTitleRow.number + 3;

    worksheet.getCell(`A${termsRow}`).value = 'Terms & Conditions:';
    worksheet.getCell(`A${termsRow}`).style = {
      ...cellStyle,
      font: { bold: true },
    };

    worksheet.mergeCells(`B${termsRow}:F${termsRow + 2}`);

    const termsCell = worksheet.getCell(`B${termsRow}`);
    termsCell.value = modelData.terms_conditions || '';
    termsCell.style = {
      ...commentStyle,
      alignment: { wrapText: true, vertical: 'top' },
    };

    for (let row = termsRow; row <= termsRow + 2; row++) {
      for (let col = 2; col <= 6; col++) {
        worksheet.getCell(row, col).style = {
          border: {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' },
          },
        };
      }
    }
    worksheet.addRow([]);
    worksheet.addRow([]);

    //Signature row

    const safeMergeCells = (worksheet: ExcelJS.Worksheet, range: string) => {
      try {
        if (!range.match(/^[A-Z]+\d+:[A-Z]+\d+$/)) return false;
        worksheet.mergeCells(range);
        return true;
      } catch (e) {
        console.error(`Failed to merge ${range}:`, e);
        return false;
      }
    };

    worksheet.addRow([]);

    // Signature section
    worksheet.addRow([]);
    worksheet.addRow([]);

    const signatureRow = worksheet.lastRow.number - 1;

    const signatureConfig = [
      {
        header: 'Prepared By',
        value: modelData.preparedBy?.name || '',
        startCol: 1,
        endCol: 2,
      },
      {
        header: 'Noted By',
        value: modelData.noted_by || '',
        startCol: 3,
        endCol: 4,
      },
      {
        header: 'Approved By',
        value: modelData.approvedBy?.name || '',
        startCol: 5,
        endCol: 6,
      },
    ];

    signatureConfig.forEach((config) => {
      const mergeRange = `${String.fromCharCode(64 + config.startCol)}${signatureRow}:${String.fromCharCode(64 + config.endCol)}${signatureRow + 1}`;
      safeMergeCells(worksheet, mergeRange);

      const cell = worksheet.getCell(signatureRow, config.startCol);
      cell.value = {
        richText: [
          { text: config.header + '\n', font: { bold: true } },
          { text: config.value },
        ],
      };

      cell.style = {
        alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
        font: { name: 'Calibri', size: 11 },
      };

      for (let row = signatureRow; row <= signatureRow + 1; row++) {
        for (let col = config.startCol; col <= config.endCol; col++) {
          worksheet.getCell(row, col).style = {
            ...worksheet.getCell(row, col).style,
            border: {
              top: { style: 'thin' },
              bottom: { style: 'thin' },
              left: { style: 'thin' },
              right: { style: 'thin' },
            },
          };
        }
      }
    });

    worksheet.columns = [
      { width: 20 },
      { width: 20 },
      { width: 20 },
      { width: 20 },
      { width: 20 },
      { width: 20 },
    ];

    worksheet.columns = [
      { width: 15 },
      { width: 25 },
      { width: 5 },
      { width: 15 },
      { width: 25 },
      { width: 25 },
    ];

    const buffer = await workbook.xlsx.writeBuffer();
    const data = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  }

  ////JOB Costing///
  async excelRecordJobCosting(modelData: any, page: string): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Job Costing');

    // Styles
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16, color: { argb: 'FF000000' } },
      alignment: { horizontal: 'center' as const },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'f2f2f2' },
      },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      alignment: { horizontal: 'left' as const },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      font: { color: { argb: 'FF000000' } },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
      alignment: {
        horizontal: 'left' as const,
        vertical: 'middle' as const,
      },
    };

    const numberCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: {
        horizontal: 'right' as const,
        vertical: 'middle' as const,
      },
      numFmt: '#,##0.00',
    };

    const commentStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: { vertical: 'top', wrapText: true },
    };

    // 1. Main Title
    const titleRow = worksheet.addRow(['JOB COSTING SHEET']);
    titleRow.height = 25;
    worksheet.mergeCells('A1:H1');
    titleRow.getCell(1).style = titleStyle;

    // 2. Header Information Section
    const headerTitleRow = worksheet.addRow(['Header Information']);
    headerTitleRow.height = 20;
    worksheet.mergeCells(`A${headerTitleRow.number}:H${headerTitleRow.number}`);
    headerTitleRow.getCell(1).style = sectionTitleStyle;

    // Left Header Data (Columns A-B)
    const leftHeaderData = [
      ['JC No', modelData.jobcost_no || ''],
      ['Document Date', modelData.document_date || ''],
      ['JTS No', modelData.jts_no || ''],
      ['JTS Date', modelData.jts_date || ''],
      ['Project Code', modelData.project_code || ''],
      ['Project Name', modelData.project_name || ''],
      ['Customer', modelData.customer_name || ''],
    ];

    leftHeaderData.forEach(([label, value], index) => {
      const rowNum = 3 + index;
      worksheet.getCell(`A${rowNum}`).value = label;
      worksheet.getCell(`B${rowNum}`).value = value;

      worksheet.getCell(`A${rowNum}`).style = {
        ...cellStyle,
        font: { bold: true },
      };
      worksheet.getCell(`B${rowNum}`).style = cellStyle;
    });

    // Right Header Data (Columns E-F)
    const rightHeaderData = [
      ['Contract Ref', modelData.contract_refno || ''],
      ['Project Manager', modelData.project_manager_name || ''],
      ['Proposal By', modelData.proposalby_name || ''],
      ['Contract Value', modelData.contract_value || ''],
      ['Duration (Months)', modelData.duration || ''],
      ['Task', modelData.task || ''],
    ];

    rightHeaderData.forEach(([label, value], index) => {
      const rowNum = 3 + index;
      worksheet.getCell(`E${rowNum}`).value = label;
      worksheet.getCell(`F${rowNum}`).value = value;

      worksheet.getCell(`E${rowNum}`).style = {
        ...cellStyle,
        font: { bold: true },
        alignment: { horizontal: 'left' },
      };
      worksheet.getCell(`F${rowNum}`).style = {
        ...cellStyle,
        alignment: { horizontal: 'left' },
      };

      // Format contract value as number
      if (label === 'Contract Value' && value) {
        worksheet.getCell(`F${rowNum}`).numFmt = '#,##0.00';
      }
    });

    // 3. Direct Cost Section
    worksheet.addRow([]);

    const directCostTitleRow = worksheet.addRow(['Direct Cost']);
    directCostTitleRow.height = 20;
    worksheet.mergeCells(
      `A${directCostTitleRow.number}:H${directCostTitleRow.number}`,
    );
    directCostTitleRow.getCell(1).style = sectionTitleStyle;

    const directCostHeader = worksheet.addRow([
      'No',
      'Cost Center Code',
      'Cost Center Name',
      'Unit',
      'Quantity',
      'Unit Price',
      'Total Cost',
      'Remarks',
    ]);

    directCostHeader.eachCell((cell) => {
      cell.style = headerStyle;
    });

    // Direct Cost Data
    const validDirectCosts = modelData.direct_cost?.filter(
      (cost: any) => cost.id,
    );

    validDirectCosts?.forEach((cost: any, index: number) => {
      const row = worksheet.addRow([
        index + 1,
        cost.costcenter_code || '',
        cost.costcenter_name || '',
        cost.unit || '',
        cost.quantity || '',
        cost.unit_price || '',
        cost.total_cost || '',
        cost.remarks || '',
      ]);

      // Format number columns
      [5, 6, 7].forEach((colNum) => {
        if (row.getCell(colNum).value) {
          row.getCell(colNum).numFmt = '#,##0.00';
        }
      });

      row.eachCell((cell) => {
        cell.style = cellStyle;
      });
    });

    // Add Direct Cost Summary
    const directCostSummaryRow = worksheet.addRow([
      '',
      '',
      'Total Direct Cost:',
      '',
      '',
      '',
      modelData.total_direct_cost || '',
      '',
    ]);
    directCostSummaryRow.getCell(3).style = {
      ...cellStyle,
      font: { bold: true },
    };
    directCostSummaryRow.getCell(7).style = {
      ...numberCellStyle,
      font: { bold: true },
    };
    directCostSummaryRow.getCell(7).numFmt = '#,##0.00';

    // 4. Indirect Cost Section
    worksheet.addRow([]);

    const indirectCostTitleRow = worksheet.addRow(['Indirect Cost']);
    indirectCostTitleRow.height = 20;
    worksheet.mergeCells(
      `A${indirectCostTitleRow.number}:H${indirectCostTitleRow.number}`,
    );
    indirectCostTitleRow.getCell(1).style = sectionTitleStyle;

    const indirectCostHeader = worksheet.addRow([
      'No',
      'Cost Center Code',
      'Cost Center Name',
      'Unit',
      'Quantity',
      'Unit Price',
      'Total Cost',
      'Remarks',
    ]);

    indirectCostHeader.eachCell((cell) => {
      cell.style = headerStyle;
    });

    // Indirect Cost Data
    const validIndirectCosts = modelData.indirect_cost?.filter(
      (cost: any) => cost.id,
    );

    validIndirectCosts?.forEach((cost: any, index: number) => {
      const row = worksheet.addRow([
        index + 1,
        cost.costcenter_code || '',
        cost.costcenter_name || '',
        cost.unit || '',
        cost.quantity || '',
        cost.unit_price || '',
        cost.total_cost || '',
        cost.remarks || '',
      ]);

      // Format number columns
      [5, 6, 7].forEach((colNum) => {
        if (row.getCell(colNum).value) {
          row.getCell(colNum).numFmt = '#,##0.00';
        }
      });

      row.eachCell((cell) => {
        cell.style = cellStyle;
      });
    });

    // Add Indirect Cost Summary
    const indirectCostSummaryRow = worksheet.addRow([
      '',
      '',
      'Total Indirect Cost:',
      '',
      '',
      '',
      modelData.total_indirect_cost || '',
      '',
    ]);
    indirectCostSummaryRow.getCell(3).style = {
      ...cellStyle,
      font: { bold: true },
    };
    indirectCostSummaryRow.getCell(7).style = {
      ...numberCellStyle,
      font: { bold: true },
    };
    indirectCostSummaryRow.getCell(7).numFmt = '#,##0.00';

    // 5. Total Cost Section
    worksheet.addRow([]);

    const totalCostRow = worksheet.addRow([
      '',
      '',
      'Total Cost:',
      '',
      '',
      '',
      modelData.total_cost || '',
      '',
    ]);
    totalCostRow.getCell(3).style = { ...cellStyle, font: { bold: true } };
    totalCostRow.getCell(7).style = {
      ...numberCellStyle,
      font: { bold: true },
    };
    totalCostRow.getCell(7).numFmt = '#,##0.00';

    // 6. Remarks Section
    worksheet.addRow([]);

    const remarksRow = worksheet.addRow(['Remarks:', modelData.remarks || '']);
    worksheet.mergeCells(`B${remarksRow.number}:H${remarksRow.number}`);

    remarksRow.getCell(1).style = {
      ...cellStyle,
      font: { bold: true },
      alignment: { vertical: 'top' },
    };

    remarksRow.getCell(2).style = {
      ...commentStyle,
      alignment: { wrapText: true, vertical: 'top' },
      border: {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' },
      },
    };

    remarksRow.getCell(1).style.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' },
    };

    for (let col = 2; col <= 8; col++) {
      const cell = remarksRow.getCell(col);
      cell.style = {
        ...commentStyle,
        alignment: { wrapText: true, vertical: 'top' },
        border: {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        },
      };
    }

    remarksRow.height = Math.max(
      20,
      (modelData.remarks?.split('\n').length || 1) * 20,
    );

    // 7. Signature Section
    worksheet.addRow([]);
    worksheet.addRow([]);

    const signatureRow = worksheet.addRow([]);
    signatureRow.height = 40;

    const signatureConfig = [
      {
        header: 'Prepared By',
        value: modelData.preparedBy?.name || '',
        range: 'A:B',
      },
      {
        header: 'Approved By',
        value: modelData.approvedBy?.name || '',
        range: 'E:F',
      },
    ];

    signatureConfig.forEach((config) => {
      const [startCol, endCol] = config.range.split(':');
      const startColNum = startCol.charCodeAt(0) - 64;
      const endColNum = endCol.charCodeAt(0) - 64;
      const mergeRange = `${startCol}${signatureRow.number}:${endCol}${signatureRow.number + 1}`;

      worksheet.mergeCells(mergeRange);

      const cell = worksheet.getCell(signatureRow.number, startColNum);
      cell.value = {
        richText: [
          { text: config.header + '\n', font: { bold: true } },
          { text: config.value },
        ],
      };

      cell.style = {
        alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
        border: {
          top: { style: 'thin' },
          bottom: { style: 'thin' },
          left: { style: 'thin' },
          right: { style: 'thin' },
        },
      };

      // Apply borders to all cells in the merged range
      for (
        let row = signatureRow.number;
        row <= signatureRow.number + 1;
        row++
      ) {
        for (let col = startColNum; col <= endColNum; col++) {
          worksheet.getCell(row, col).style = {
            ...worksheet.getCell(row, col).style,
            border: {
              top: { style: 'thin' },
              bottom: { style: 'thin' },
              left: { style: 'thin' },
              right: { style: 'thin' },
            },
          };
        }
      }
    });

    // Set column widths
    worksheet.columns = [
      { width: 8 }, // No
      { width: 15 }, // Cost Center Code
      { width: 25 }, // Cost Center Name
      { width: 10 }, // Unit
      { width: 10 }, // Quantity
      { width: 12 }, // Unit Price
      { width: 12 }, // Total Cost
      { width: 25 }, // Remarks
    ];

    const buffer = await workbook.xlsx.writeBuffer();
    const data = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  }

  ///////SALES ENQUIRY/////
  async excelRecordSalesEnquiry(modelData: any, page: string): Promise<void> {
    console.log('modelDataSales', modelData);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Sales Enquiry');

    // Styles
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16, color: { argb: 'FF000000' } },
      alignment: { horizontal: 'center' as const },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'f2f2f2' },
      },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      alignment: { horizontal: 'left' as const },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      font: { color: { argb: 'FF000000' } },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
      alignment: {
        horizontal: 'left' as const,
        vertical: 'middle' as const,
      },
    };

    const numberCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: {
        horizontal: 'right' as const,
        vertical: 'middle' as const,
      },
      numFmt: '#,##0.00',
    };

    const commentStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: { vertical: 'top', wrapText: true },
    };

    // 1. Main Title
    const titleRow = worksheet.addRow(['SALES ENQUIRY']);
    titleRow.height = 25;
    worksheet.mergeCells('A1:J1');
    titleRow.getCell(1).style = titleStyle;
    // 2. Customer and Enquiry Information
    const customerTitleRow = worksheet.addRow([
      'Customer Information',
      '',
      '',
      '',
      '',
      'Enquiry Information',
    ]);
    customerTitleRow.height = 20;
    worksheet.mergeCells(
      `A${customerTitleRow.number}:E${customerTitleRow.number}`,
    );
    worksheet.mergeCells(
      `F${customerTitleRow.number}:J${customerTitleRow.number}`,
    );
    customerTitleRow.getCell(1).style = sectionTitleStyle;
    customerTitleRow.getCell(6).style = sectionTitleStyle;

    // Customer Data
    const customerData = [
      ['Customer', modelData.customer?.code || ''],
      ['Name', modelData.customer?.name || ''],
      ['Contact Person', modelData.ContactPersonName || ''],
      ['Customer Ref No.', modelData.customer_ref_no || ''],
      ['Project Name', modelData.project_name || ''],
      ['Currency Type', modelData.currency_type || ''],
      ['Branch', modelData.BranchName || ''],
      [
        'Currency / Rate',
        `${modelData.CurrencyName} / ${modelData.exchange_rate}` || '',
      ],
    ];

    // Enquiry Data
    const enquiryData = [
      ['Enquiry No', modelData.enquiry_no || ''],
      ['Status', modelData.status || ''],
      [
        'Document Date',
        modelData.enquiry_date
          ? new Date(modelData.enquiry_date).toLocaleDateString()
          : '',
      ],
      [
        'Valid Until',
        modelData.valid_until
          ? new Date(modelData.valid_until).toLocaleDateString()
          : '',
      ],
      ['Type', modelData.sales_type || ''],
      ['Payment Terms', modelData.PaymentName || ''],
      ['Bid/Not Bid', modelData.is_bid || ''],
      ['Comments', modelData.remarks || ''],
      ['Reason for Not Bid', modelData.notbid_reasons || ''],
      ['Exchange Rate', modelData.exchange_rate || ''],
      [
        'Posting Date',
        modelData.posting_date
          ? new Date(modelData.posting_date).toLocaleDateString()
          : '',
      ],
      [
        'Due Date',
        modelData.due_date
          ? new Date(modelData.due_date).toLocaleDateString()
          : '',
      ],
    ];

    const maxRows = Math.max(customerData.length, enquiryData.length);

    for (let i = 0; i < maxRows; i++) {
      const rowNum = customerTitleRow.number + 1 + i;

      // Customer Data (Left side - Columns A-B)
      if (i < customerData.length) {
        worksheet.getCell(`A${rowNum}`).value = customerData[i][0];
        worksheet.getCell(`B${rowNum}`).value = customerData[i][1];

        worksheet.getCell(`A${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };
        worksheet.getCell(`B${rowNum}`).style = cellStyle;
      }

      // Enquiry Data (Right side - Columns F-G)
      if (i < enquiryData.length) {
        worksheet.getCell(`F${rowNum}`).value = enquiryData[i][0];
        worksheet.getCell(`G${rowNum}`).value = enquiryData[i][1];

        worksheet.getCell(`F${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };
        worksheet.getCell(`G${rowNum}`).style = cellStyle;
      }
    }
    // 4. Items Section
    worksheet.addRow([]);

    const itemsTitleRow = worksheet.addRow(['Items']);
    itemsTitleRow.height = 20;
    worksheet.mergeCells(`A${itemsTitleRow.number}:S${itemsTitleRow.number}`);
    itemsTitleRow.getCell(1).style = sectionTitleStyle;

    const itemsHeader = worksheet.addRow([
      'Item No.',
      'Name',
      'Technical Specification',
      'Quantity',
      'UoM Code',
      'Unit Price',
      'Price Before Discount',
      'Discount %',
      'Discount',
      'Price After Discount',
      'Total(LC)',
      'Tax Code',
      'Tax Value',
      'Warehouse',
      'Department',
      'Employee',
      'Site',
      'Cost Center',
      'Remarks',
    ]);

    itemsHeader.eachCell((cell) => {
      cell.style = headerStyle;
    });

    // Items Data

    const validItems = modelData.items?.filter((item: any) => item.item_id);

    validItems?.forEach((item: any, index: number) => {
      const row = worksheet.addRow([
        item.item_no || '',

        item.item_name || '',

        item.technical_specification || '',

        item.quantity || '',

        item.uom_name || item.uom_code || '',

        item.unit_price || '',

        item.sub_total || '',

        item.discount_percent || '',

        item.discount || '',

        item.total_after_discount || '',

        item.total || '',

        item.tax_name || '',

        item.tax_amount || '',

        item.warehouse_code && item.warehouse_name
          ? `${item.warehouse_code} - ${item.warehouse_name}`
          : item.warehouse_name ||
            (item.warehouse_id ? `ID: ${item.warehouse_id}` : ''),

        ' Department',

        modelData.buyer?.name || 'Sales Employee',

        modelData.BranchName || 'Main Site',

        item.cost_center_id || '',

        item.remarks || '',
      ]);

      // Format number columns
      [3, 5, 6, 7, 8, 9, 10].forEach((colNum) => {
        if (row.getCell(colNum).value) {
          row.getCell(colNum).numFmt = '#,##0.00';
        }
      });

      row.eachCell((cell) => {
        cell.style = cellStyle;
      });
    });

    // 5. Summary Section
    worksheet.addRow([]);

    const summaryTitleRow = worksheet.addRow(['Summary']);
    summaryTitleRow.height = 20;
    worksheet.mergeCells(
      `A${summaryTitleRow.number}:K${summaryTitleRow.number}`,
    );
    summaryTitleRow.getCell(1).style = sectionTitleStyle;

    // Left side data (Sales Employee, Owner, Remarks)
    const leftSummaryData = [
      ['Sales Employee', modelData.sales_emp_id || ''],
      ['Owner', modelData.owner?.name || ''],
      ['Remarks', modelData.remarks || ''],
    ];

    // Right side data (Financial fields)
    const rightSummaryData = [
      ['Total Before Discount', modelData.sub_total || ''],
      ['Discount', modelData.discount || ''],
      ['Gross Amount', modelData.gross_amount || ''],
      ['Freight', modelData.freight || ''],
      ['Tax', modelData.tax || ''],
      ['Round Off', modelData.round_off || ''],
      ['Total', modelData.total || ''],
    ];

    const startRow = itemsTitleRow.number + 3 + validItems.length + 2;

    // Add left side data (columns A-B)
    leftSummaryData.forEach(([label, value], index) => {
      const rowNum = startRow + index;
      worksheet.getCell(`A${rowNum}`).value = label;
      worksheet.getCell(`B${rowNum}`).value = value;

      worksheet.getCell(`A${rowNum}`).style = {
        ...cellStyle,
        font: { bold: true },
      };
      worksheet.getCell(`B${rowNum}`).style = cellStyle;

      if (label === 'Remarks') {
        worksheet.getCell(`B${rowNum}`).style = {
          ...cellStyle,
          alignment: { wrapText: true, vertical: 'top' },
        };
        worksheet.mergeCells(`B${rowNum}:D${rowNum}`);
      }
    });

    // Add right side data (columns F-G)
    rightSummaryData.forEach(([label, value], index) => {
      const rowNum = startRow + index;
      worksheet.getCell(`F${rowNum}`).value = label;
      worksheet.getCell(`G${rowNum}`).value = value;

      worksheet.getCell(`F${rowNum}`).style = {
        ...cellStyle,
        font: { bold: true },
      };
      worksheet.getCell(`G${rowNum}`).style = {
        ...cellStyle,
        numFmt: '#,##0.00',
      };

      // Highlight the "Total" row
      if (label === 'Total') {
        worksheet.getCell(`F${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true, color: { argb: 'FFFFFFFF' } },
          fill: {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF0070C0' },
          },
        };
        worksheet.getCell(`G${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true, color: { argb: 'FFFFFFFF' } },
          fill: {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF0070C0' },
          },
          numFmt: '#,##0.00',
        };
      }
    });

    worksheet.getColumn(1).width = 20;
    worksheet.getColumn(2).width = 30;
    worksheet.getColumn(6).width = 20;
    worksheet.getColumn(7).width = 15;

    // Set column widths
    worksheet.columns = [
      { width: 10 }, // Item No.
      { width: 25 }, // Name
      { width: 10 }, // Quantity
      { width: 10 }, // UoM Code
      { width: 12 }, // Unit Price
      { width: 18 }, // Price Before Discount
      { width: 12 }, // Discount %
      { width: 12 }, // Discount
      { width: 18 }, // Price After Discount
      { width: 15 }, // Footer Discount
      { width: 12 }, // Total
    ];

    // Adjust width for customer info columns
    worksheet.getColumn(1).width = 20;
    worksheet.getColumn(2).width = 30;

    const buffer = await workbook.xlsx.writeBuffer();
    const data = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  }

  //////SALES QUOTATION/////////
  async excelRecordSalesQuotation(modelData: any, page: string): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Sales Quotation');

    // Styles
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16, color: { argb: 'FF000000' } },
      alignment: { horizontal: 'center' as const },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'f2f2f2' },
      },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      alignment: { horizontal: 'left' as const },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      font: { color: { argb: 'FF000000' } },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
      alignment: {
        horizontal: 'left' as const,
        vertical: 'middle' as const,
      },
    };

    const numberCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: {
        horizontal: 'right' as const,
        vertical: 'middle' as const,
      },
      numFmt: '#,##0.00',
    };

    const commentStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: { vertical: 'top', wrapText: true },
    };

    // 1. Main Title
    const titleRow = worksheet.addRow(['SALES QUOTATION']);
    titleRow.height = 25;
    worksheet.mergeCells('A1:K1');
    titleRow.getCell(1).style = titleStyle;

    // 2. Customer and Quotation Information
    // 2. Customer and Quotation Information
    const customerTitleRow = worksheet.addRow([
      'Customer Information',
      '',
      '',
      '',
      '',
      'Quotation Information',
    ]);
    customerTitleRow.height = 20;
    worksheet.mergeCells(
      `A${customerTitleRow.number}:E${customerTitleRow.number}`,
    );
    worksheet.mergeCells(
      `F${customerTitleRow.number}:K${customerTitleRow.number}`,
    );
    customerTitleRow.getCell(1).style = sectionTitleStyle;
    customerTitleRow.getCell(6).style = sectionTitleStyle;

    // Customer Data (Left Side - Columns A-B) - arranged in desired order
    const customerData = [
      ['Customer', modelData.customer?.code || ''],
      ['Name', modelData.customer?.name || ''],
      ['Contact Person', modelData.ContactPersonName || ''],
      ['Customer Ref No.', modelData.customer_ref_no || ''],
      ['Project Code', modelData.bp_project?.code || ''],
      [
        'Project Name',
        modelData.project_name || modelData.bp_project?.name || '',
      ],
      ['Currency Type', modelData.currency_type || ''],
      ['Currency / Rate', modelData.CurrencyName || ''],
      ['Branch', modelData.BranchName || ''],
      [
        'Posting Date',
        modelData.posting_date
          ? new Date(modelData.posting_date).toLocaleDateString()
          : '',
      ],
      [
        'Due Date',
        modelData.due_date
          ? new Date(modelData.due_date).toLocaleDateString()
          : '',
      ],
      [
        'Convert Currency / Rate',
        `${modelData.ConvertCurrencyName} / ${modelData.convert_currency_rate}` ||
          '',
      ],
      ['Revision', modelData.revision_id || ''],
    ];

    // Quotation Data (Right Side - Columns F-G) - arranged in desired order
    const quotationData = [
      ['Quotation No', modelData.quotation_no || ''],
      ['Status', modelData.status || ''],
      [
        'Document Date',
        modelData.quotation_date
          ? new Date(modelData.quotation_date).toLocaleDateString()
          : '',
      ],
      [
        'Valid Until',
        modelData.valid_until
          ? new Date(modelData.valid_until).toLocaleDateString()
          : '',
      ],
      ['Payment Terms', modelData.PaymentName || ''],
      ['Type', modelData.sales_type || ''],
      ['Exchange Rate', modelData.exchange_rate || ''],
      ['Comments', modelData.remarks || ''],
      ['Lead Time', modelData.lead_time || ''],
      ['Convert Currency Rate', modelData.convert_currency_rate || ''],
    ];

    const maxRows = Math.max(customerData.length, quotationData.length);

    for (let i = 0; i < maxRows; i++) {
      const rowNum = customerTitleRow.number + 1 + i;

      // Customer Data (Left side - Columns A-B)
      if (i < customerData.length) {
        worksheet.getCell(`A${rowNum}`).value = customerData[i][0];
        worksheet.getCell(`B${rowNum}`).value = customerData[i][1];

        worksheet.getCell(`A${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };
        worksheet.getCell(`B${rowNum}`).style = cellStyle;
      }

      // Quotation Data (Right side - Columns F-G)
      if (i < quotationData.length) {
        worksheet.getCell(`F${rowNum}`).value = quotationData[i][0];
        worksheet.getCell(`G${rowNum}`).value = quotationData[i][1];

        worksheet.getCell(`F${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };
        worksheet.getCell(`G${rowNum}`).style = cellStyle;
      }
    }

    // 3. Items Section
    worksheet.addRow([]);

    const itemsTitleRow = worksheet.addRow(['Contents']);
    itemsTitleRow.height = 20;
    worksheet.mergeCells(`A${itemsTitleRow.number}:X${itemsTitleRow.number}`);
    itemsTitleRow.getCell(1).style = sectionTitleStyle;

    const itemsHeader = worksheet.addRow([
      'Item No.',
      'Name',
      'Technical Specification',
      'Quantity',
      'UoM Code',
      'Rate Rev from Supplier',
      'Standard Price',
      'Profit %',
      'Unit Price',
      'Price Before Discount',
      'Discount %',
      'Discount',
      'Price After Discount',
      'Total(LC)',
      'Tax Code',
      'Tax Value',
      'Warehouse',
      'Department',
      'Employee',
      'Site',
      'Cost Center',
      'Remarks',
      'Line Status',
      'Open Qty',
      // 'Footer Discount',
      // 'Total'
    ]);

    itemsHeader.eachCell((cell) => {
      cell.style = headerStyle;
    });

    // Items Data
    const validItems = modelData.items?.filter((item: any) => item.item_id);
    console.log('validItems', validItems);

    validItems?.forEach((item: any, index: number) => {
      const row = worksheet.addRow([
        item.item_no || '',
        item.item_name || '',
        item.technical_specification || '',
        item.quantity || '',
        item.uom_name || item.uom_code || '',
        item.revision_rate || '',
        item.standard_price || '',
        item.profit_percent || '',
        item.unit_price || '',
        item.sub_total || '',
        item.discount_percent || '',
        item.discount || '',
        item.total_after_discount || '',
        item.total || '',
        item.tax_name || '',
        item.tax_amount || '',
        item.warehouse_code && item.warehouse_name
          ? `${item.warehouse_code} - ${item.warehouse_name}`
          : item.warehouse_name || '',
        modelData.bp_project?.name || '',
        modelData.buyer?.name || '',
        '',
        item.cost_center_id || '',
        item.remarks || '',
        item.status === 1 ? 'Active' : 'Inactive',
        item.remaining_qty || item.quantity || '',
      ]);

      // Format number columns
      [3, 5, 6, 7, 8, 9, 10].forEach((colNum) => {
        if (row.getCell(colNum).value) {
          row.getCell(colNum).numFmt = '#,##0.00';
        }
      });

      row.eachCell((cell) => {
        cell.style = cellStyle;
      });
    });

    // 4. Summary Section
    worksheet.addRow([]);

    const summaryTitleRow = worksheet.addRow(['Summary']);
    summaryTitleRow.height = 20;
    worksheet.mergeCells(
      `A${summaryTitleRow.number}:K${summaryTitleRow.number}`,
    );
    summaryTitleRow.getCell(1).style = sectionTitleStyle;

    // Left side data (Sales Employee, Owner, Remarks)
    const leftSummaryData = [
      ['Sales Employee', modelData.owner?.name || ''],
      ['Owner', modelData.owner?.name || ''],
      ['Remarks', modelData.remarks || ''],
    ];

    // Right side data (Financial fields)
    const rightSummaryData = [
      ['Total Before Discount', modelData.sub_total || ''],
      ['Discount', modelData.discount || ''],
      ['Gross Amount', modelData.gross_amount || ''],
      ['Freight', modelData.freight || ''],
      ['Tax', modelData.tax || ''],
      ['Round Off', modelData.round_off || ''],
      ['Total', modelData.total || ''],
    ];

    const startRow = itemsTitleRow.number + 3 + validItems.length + 2;

    // Add left side data (columns A-B)
    leftSummaryData.forEach(([label, value], index) => {
      const rowNum = startRow + index;
      worksheet.getCell(`A${rowNum}`).value = label;
      worksheet.getCell(`B${rowNum}`).value = value;

      worksheet.getCell(`A${rowNum}`).style = {
        ...cellStyle,
        font: { bold: true },
      };
      worksheet.getCell(`B${rowNum}`).style = cellStyle;

      if (label === 'Remarks') {
        worksheet.getCell(`B${rowNum}`).style = {
          ...cellStyle,
          alignment: { wrapText: true, vertical: 'top' },
        };
        worksheet.mergeCells(`B${rowNum}:D${rowNum}`);
      }
    });

    // Add right side data (columns F-G)
    rightSummaryData.forEach(([label, value], index) => {
      const rowNum = startRow + index;
      worksheet.getCell(`F${rowNum}`).value = label;
      worksheet.getCell(`G${rowNum}`).value = value;

      worksheet.getCell(`F${rowNum}`).style = {
        ...cellStyle,
        font: { bold: true },
      };
      worksheet.getCell(`G${rowNum}`).style = {
        ...cellStyle,
        numFmt: '#,##0.00',
      };

      // Highlight the "Total" row
      if (label === 'Total') {
        worksheet.getCell(`F${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true, color: { argb: 'FFFFFFFF' } },
          fill: {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF0070C0' },
          },
        };
        worksheet.getCell(`G${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true, color: { argb: 'FFFFFFFF' } },
          fill: {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF0070C0' },
          },
          numFmt: '#,##0.00',
        };
      }
    });

    // Set column widths
    worksheet.columns = [
      { width: 10 }, // Item No.
      { width: 25 }, // Name
      { width: 10 }, // Quantity
      { width: 10 }, // UoM Code
      { width: 12 }, // Unit Price
      { width: 18 }, // Price Before Discount
      { width: 12 }, // Discount %
      { width: 12 }, // Discount
      { width: 18 }, // Price After Discount
      { width: 15 }, // Footer Discount
      { width: 12 }, // Total
    ];

    // Adjust width for customer info columns
    worksheet.getColumn(1).width = 20;
    worksheet.getColumn(2).width = 30;

    const buffer = await workbook.xlsx.writeBuffer();
    const data = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  }

  //////SALES ORDER//////////
  async excelRecordSalesOrders(modelData: any, page: string, branchList: any[] = []): Promise<void> {
  console.log('salesorders', modelData);

  // Look up branch name from the already-loaded dropdown list (no API call needed)
  let branchDisplay = '';
  if (modelData.branch_showroom_id && branchList?.length) {
    const matchedBranch = branchList.find((b: any) => b.id === modelData.branch_showroom_id);
    branchDisplay = matchedBranch ? matchedBranch.name : '';
  }

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Sales Order');

    // Styles
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16, color: { argb: 'FF000000' } },
      alignment: { horizontal: 'center' as const },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'f2f2f2' },
      },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      alignment: { horizontal: 'left' as const },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      font: { color: { argb: 'FF000000' } },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
      alignment: {
        horizontal: 'left' as const,
        vertical: 'middle' as const,
      },
    };

    const numberCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: {
        horizontal: 'right' as const,
        vertical: 'middle' as const,
      },
      numFmt: '#,##0.00',
    };

    const commentStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: { vertical: 'top', wrapText: true },
    };

    // 1. Main Title
    const titleRow = worksheet.addRow(['SALES ORDER']);
    titleRow.height = 20;
    worksheet.mergeCells('A1:J1');
    titleRow.getCell(1).style = titleStyle;

    // 2. Customer and Order Information
  const customerTitleRow = worksheet.addRow([
  'Customer Information',
  '',
  '',
  '',
  '',
  'Sales Employee',
]);
customerTitleRow.height = 16;
worksheet.mergeCells(`A${customerTitleRow.number}:E${customerTitleRow.number}`);
worksheet.mergeCells(`F${customerTitleRow.number}:K${customerTitleRow.number}`);
customerTitleRow.getCell(1).style = sectionTitleStyle;
customerTitleRow.getCell(6).style = sectionTitleStyle;

// Customer Data (Left Side - Columns A-B)
const customerData = [
  ['Customer', modelData.customer?.code || ''],
  ['Name', modelData.customer?.name || ''],
  ['Order No', modelData.order_no || ''],
  ['Status', modelData.status || ''],
  ['Document Date', modelData.order_date ? new Date(modelData.order_date).toLocaleDateString() : ''],
  ['Delivery Date', modelData.valid_until ? new Date(modelData.valid_until).toLocaleDateString() : ''],
  // ['Branch', modelData.branch_showroom?.name || modelData.branch_showroom_name || modelData.BranchShowroomName || ''],
  ['Branch', branchDisplay],
];

// Sales Employee Data (Right Side - Columns F-G)
const salesEmpData = [
  ['Owner', modelData.owner?.name || ''],
  ['Remarks', modelData.remarks || ''],
];

const maxRows = Math.max(customerData.length, salesEmpData.length);

for (let i = 0; i < maxRows; i++) {
  const rowNum = customerTitleRow.number + 1 + i;

  // Customer Data (Left side - Columns A-B)
  if (i < customerData.length) {
    worksheet.getCell(`A${rowNum}`).value = customerData[i][0];
    worksheet.getCell(`B${rowNum}`).value = customerData[i][1];

    worksheet.getCell(`A${rowNum}`).style = { ...cellStyle, font: { bold: true } };
    worksheet.getCell(`B${rowNum}`).style = cellStyle;
  }

  // Sales Employee Data (Right side - Columns F-G)
  if (i < salesEmpData.length) {
    worksheet.getCell(`F${rowNum}`).value = salesEmpData[i][0];
    worksheet.getCell(`G${rowNum}`).value = salesEmpData[i][1];

    worksheet.getCell(`F${rowNum}`).style = { ...cellStyle, font: { bold: true } };

    if (salesEmpData[i][0] === 'Remarks') {
      worksheet.getCell(`G${rowNum}`).style = {
        ...cellStyle,
        alignment: { wrapText: true, vertical: 'top' },
      };
      worksheet.mergeCells(`G${rowNum}:K${rowNum}`);
    } else {
      worksheet.getCell(`G${rowNum}`).style = cellStyle;
    }
  }
}

    // 3. Items Section
    worksheet.addRow([]);

    const itemsTitleRow = worksheet.addRow(['Contents']);
    itemsTitleRow.height = 18;
    worksheet.mergeCells(`A${itemsTitleRow.number}:G${itemsTitleRow.number}`);
    itemsTitleRow.getCell(1).style = sectionTitleStyle;

    const itemsHeader = worksheet.addRow([
      'Item No.',
      'Name',
      'Quantity',
      'Sold Price',
      'Total(LC)',
      'UoM Code',
      // 'Rate Rev from Supplier',
      // 'Unit Price',
      // 'Price Before Discount',
      // 'Discount %',
      // 'Discount',
      // 'Price After Discount',
      // 'Tax Code',
      // 'Tax Value',
      'Warehouse',
      // 'Department',
      // 'Employee',
      // 'Site',
      // 'Project Cost Center',
      // 'Remarks',
      // 'Line Status',
      // 'Open Qty',
    ]);

    itemsHeader.eachCell((cell) => {
      cell.style = headerStyle;
    });

    // Items Data
    const validItems = modelData.items?.filter((item: any) => item.item_id);

    validItems?.forEach((item: any, index: number) => {
      const row = worksheet.addRow([
        item.item_no || '',
        item.item_name || '',
        item.quantity || '',
        item.sold_price || '',
        item.total || '',
        item.uom_name || '',
        // item.unit_price || '',
        // item.sub_total || '',
        // item.discount_percent || '',
        // item.discount || '',
        // item.total_after_discount || '',
        // item.footer_discount || '',
        // item.total || '',
        // item.tax_name || '',
        // item.tax_amount || '',

        item.warehouse_code && item.warehouse_name
          ? `${item.warehouse_code} - ${item.warehouse_name}`
          : item.warehouse_name || '',

        // 'Department',

        // modelData.buyer?.name || modelData.owner?.name || '',

        // modelData.bp_project?.name || '',

        // item.cost_center_id || '',

        // item.remarks || '',

        // item.status === 1 ? 'Active' : 'Inactive',

        // item.remaining_qty || item.quantity || '',
      ]);
      // Format number columns
      [3, 4, 5].forEach((colNum) => {
        if (row.getCell(colNum).value) {
          row.getCell(colNum).numFmt = '#,##0.00';
        }
      });

      row.eachCell((cell) => {
        cell.style = cellStyle;
      });
      row.getCell(7).numFmt = '@';
    });

    // 4. Footer Totals
    worksheet.addRow([]);
    // Right side data (Financial fields)
    const rightSummaryData = [
      ['Total Before Discount', modelData.sub_total || ''],
      ['Discount', `${modelData.discount_percent || '0.000'}%`],
      ['Gross Amount', modelData.gross_amount || ''],
      ['Freight', modelData.freight || ''],
      ['Tax', modelData.tax || ''],
      // ['Round Off', modelData.round_off || ''],
      ['Total', modelData.total || ''],
    ];

    const startRow = itemsTitleRow.number + 3 + (validItems?.length || 0);

    // Add right side data (columns F-G)
    rightSummaryData.forEach(([label, value], index) => {
      const rowNum = startRow + index;
      worksheet.getCell(`F${rowNum}`).value = label;
      worksheet.getCell(`G${rowNum}`).value = value;

      worksheet.getCell(`F${rowNum}`).style = {
        ...cellStyle,
        font: { bold: true },
      };
      worksheet.getCell(`G${rowNum}`).style = {
        ...cellStyle,
        numFmt: '#,##0.00',
      };

      // Highlight the "Total" row
      if (label === 'Total') {
        worksheet.getCell(`F${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true, color: { argb: 'FFFFFFFF' } },
          fill: {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF0070C0' },
          },
        };
        worksheet.getCell(`G${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true, color: { argb: 'FFFFFFFF' } },
          fill: {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF0070C0' },
          },
          numFmt: '#,##0.00',
        };
      }
    });

    // Set column widths
    worksheet.columns = [
      { width: 16 }, // A
      { width: 22 }, // B
      { width: 9 }, // C
      { width: 9 }, // D
      { width: 9 }, // E
      { width: 16 }, // F
      { width: 28 }, // G
      { width: 9 }, // H
      { width: 9 }, // I
      { width: 9 }, // J
      { width: 9 }, // K
    ];

    // Adjust specific column widths
    worksheet.getColumn(1).width = 20; // Customer/Item No. column
    worksheet.getColumn(2).width = 30; // Name column
    worksheet.getColumn(6).width = 20; // Right side label column
    worksheet.getColumn(7).width = 28; // Right side value column

    const buffer = await workbook.xlsx.writeBuffer();
    const data = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  }

  //////SALES DELIVERY//////////////
  async excelRecordSalesDelivery(modelData: any, page: string): Promise<void> {
    console.log('modelDataSD', modelData);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Sales Delivery');

    // Styles
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16, color: { argb: 'FF000000' } },
      alignment: { horizontal: 'center' as const },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'f2f2f2' },
      },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      alignment: { horizontal: 'left' as const },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      font: { color: { argb: 'FF000000' } },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
      alignment: {
        horizontal: 'left' as const,
        vertical: 'middle' as const,
      },
    };

    const numberCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: {
        horizontal: 'right' as const,
        vertical: 'middle' as const,
      },
      numFmt: '#,##0.00',
    };

    const commentStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: { vertical: 'top', wrapText: true },
    };

    // 1. Main Title
    const titleRow = worksheet.addRow(['SALES DELIVERY']);
    titleRow.height = 25;
    worksheet.mergeCells('A1:K1');
    titleRow.getCell(1).style = titleStyle;

    // 2. Customer and Delivery Information
    // 2. Customer and Delivery Information
    const customerTitleRow = worksheet.addRow([
      'Customer Information',
      '',
      '',
      '',
      '',
      'Delivery Information',
    ]);
    customerTitleRow.height = 20;
    worksheet.mergeCells(
      `A${customerTitleRow.number}:E${customerTitleRow.number}`,
    );
    worksheet.mergeCells(
      `F${customerTitleRow.number}:K${customerTitleRow.number}`,
    );
    customerTitleRow.getCell(1).style = sectionTitleStyle;
    customerTitleRow.getCell(6).style = sectionTitleStyle;

    // Customer Data (Left Side - Columns A-B) - arranged in desired order
    const customerData = [
      ['Customer', modelData.customer?.code || ''],
      ['Name', modelData.customer?.name || ''],
      ['Contact Person', modelData.contact_person?.name || ''],
      ['Customer Ref No.', modelData.customer_ref_no || ''],
      ['Project Code', modelData.bp_project?.code || ''],
      ['Type', modelData.sales_type || ''],
      ['Project Name', modelData.bp_project?.name || ''],
      ['Currency Type', modelData.currency_type || ''],
      [
        'Currency / Rate',
        `${modelData.CurrencyName} / ${modelData.exchange_rate}` || '',
      ],
      ['Comments', modelData.remarks || ''],
      ['Branch', modelData.BranchName || ''],
    ];

    // Delivery Data (Right Side - Columns F-G) - arranged in desired order
    const deliveryData = [
      ['Delivery No', modelData.delivery_no || ''],
      ['Status', modelData.status || ''],
      [
        'Document Date',
        modelData.delivery_date
          ? new Date(modelData.delivery_date).toLocaleDateString()
          : '',
      ],
      [
        'Posting Date',
        modelData.posting_date
          ? new Date(modelData.posting_date).toLocaleDateString()
          : '',
      ],
      [
        'Due Date',
        modelData.due_date
          ? new Date(modelData.due_date).toLocaleDateString()
          : '',
      ],
      [
        'Payment Terms',
        modelData.payment_terms?.name || modelData.PaymentName || '',
      ],
      ['Exchange Rate', modelData.exchange_rate || ''],
    ];

    const maxRows = Math.max(customerData.length, deliveryData.length);

    for (let i = 0; i < maxRows; i++) {
      const rowNum = customerTitleRow.number + 1 + i;

      // Customer Data (Left side - Columns A-B)
      if (i < customerData.length) {
        worksheet.getCell(`A${rowNum}`).value = customerData[i][0];
        worksheet.getCell(`B${rowNum}`).value = customerData[i][1];

        worksheet.getCell(`A${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };
        worksheet.getCell(`B${rowNum}`).style = cellStyle;
      }

      // Delivery Data (Right side - Columns F-G)
      if (i < deliveryData.length) {
        worksheet.getCell(`F${rowNum}`).value = deliveryData[i][0];
        worksheet.getCell(`G${rowNum}`).value = deliveryData[i][1];

        worksheet.getCell(`F${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };
        worksheet.getCell(`G${rowNum}`).style = cellStyle;
      }
    }
    // 4. Items Section
    worksheet.addRow([]);

    const itemsTitleRow = worksheet.addRow(['Items']);
    itemsTitleRow.height = 20;
    worksheet.mergeCells(`A${itemsTitleRow.number}:X${itemsTitleRow.number}`);
    itemsTitleRow.getCell(1).style = sectionTitleStyle;

    const itemsHeader = worksheet.addRow([
      '#',
      'Item No.',
      'Name',
      'Stock',
      'Quantity',
      'UoM Code',
      'Unit Price',
      'Price Before Discount',
      'Discount %',
      'Discount',
      'Price After Discount',
      'Total(LC)',
      'Tax Code',
      'Tax Value',
      'Warehouse',
      'G/L Account',
      'Department',
      'Employee',
      'Site',
      'Cost Center',
      'Remarks',
      'Line Status',
      'Open Qty',
      'Item Cost',
    ]);

    // Add border to header cells
    itemsHeader.eachCell((cell, colNumber) => {
      cell.style = {
        ...headerStyle,
        border: {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        },
      };
    });

    // Items Data
    const validItems = modelData.items?.filter((item: any) => item.item_id);

    validItems?.forEach((item: any, index: number) => {
      const row = worksheet.addRow([
        index + 1,
        item.item_no || '',
        item.item_name || '',
        item.remaining_qty || item.quantity || '',
        item.quantity || '',
        item.uom_name || item.uom_code || '',
        item.unit_price || '',
        item.sub_total || '',
        item.discount_percent || '',
        item.discount || '',
        item.total_after_discount || '',
        item.total || '',
        item.tax_name || '',
        item.tax_amount || '',
        item.warehouse_code && item.warehouse_name
          ? `${item.warehouse_code} - ${item.warehouse_name}`
          : item.warehouse_name || '',
        '', // G/L Account
        modelData.bp_project?.name || '',
        modelData.buyer?.name || modelData.owner?.name || '',
        modelData.BranchName || '',
        item.cost_center_id || '',
        item.remarks || '',
        item.status === 1 ? 'Active' : 'Inactive',
        item.remaining_qty || '',
        item.item_cost || '',
      ]);

      // Add border to all cells in the row
      row.eachCell((cell, colNumber) => {
        // Define which columns should have number formatting
        const numberColumns = [4, 6, 7, 8, 9, 10, 11, 12, 14, 24];

        if (numberColumns.includes(colNumber)) {
          cell.style = {
            ...numberCellStyle,
            border: {
              top: { style: 'thin' },
              left: { style: 'thin' },
              bottom: { style: 'thin' },
              right: { style: 'thin' },
            },
          };
        } else {
          cell.style = {
            ...cellStyle,
            border: {
              top: { style: 'thin' },
              left: { style: 'thin' },
              bottom: { style: 'thin' },
              right: { style: 'thin' },
            },
          };
        }
      });
    });

    // 5. Summary Section
    worksheet.addRow([]);

    const summaryTitleRow = worksheet.addRow(['Summary']);
    summaryTitleRow.height = 20;
    worksheet.mergeCells(
      `A${summaryTitleRow.number}:L${summaryTitleRow.number}`,
    );
    summaryTitleRow.getCell(1).style = sectionTitleStyle;

    // Left side data (Sales Employee, Owner, Remarks)
    const leftSummaryData = [
      ['Sales Employee', modelData.sales_emp_id || ''],
      ['Owner', modelData.owner?.name || ''],
      ['Remarks', modelData.remarks || ''],
    ];

    // Right side data (Financial fields)
    const rightSummaryData = [
      ['Total Before Discount', modelData.sub_total || ''],
      ['Discount', modelData.discount || ''],
      ['Gross Amount', modelData.gross_amount || ''],
      ['Freight', modelData.freight || ''],
      ['Tax', modelData.tax || ''],
      ['Round Off', modelData.round_off || ''],
      ['Total', modelData.total || ''],
    ];

    const startRow = itemsTitleRow.number + 3 + (validItems?.length || 0) + 2;

    // Add left side data (columns A-B)
    leftSummaryData.forEach(([label, value], index) => {
      const rowNum = startRow + index;
      worksheet.getCell(`A${rowNum}`).value = label;
      worksheet.getCell(`B${rowNum}`).value = value;

      worksheet.getCell(`A${rowNum}`).style = {
        ...cellStyle,
        font: { bold: true },
      };
      worksheet.getCell(`B${rowNum}`).style = cellStyle;

      if (label === 'Remarks') {
        worksheet.getCell(`B${rowNum}`).style = {
          ...cellStyle,
          alignment: { wrapText: true, vertical: 'top' },
        };
        worksheet.mergeCells(`B${rowNum}:D${rowNum}`);
      }
    });

    // Add right side data (columns F-G)
    rightSummaryData.forEach(([label, value], index) => {
      const rowNum = startRow + index;
      worksheet.getCell(`F${rowNum}`).value = label;
      worksheet.getCell(`G${rowNum}`).value = value;

      worksheet.getCell(`F${rowNum}`).style = {
        ...cellStyle,
        font: { bold: true },
      };
      worksheet.getCell(`G${rowNum}`).style = numberCellStyle;

      // Highlight the "Total" row
      if (label === 'Total') {
        worksheet.getCell(`F${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true, color: { argb: 'FFFFFFFF' } },
          fill: {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF0070C0' },
          },
        };
        worksheet.getCell(`G${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true, color: { argb: 'FFFFFFFF' } },
          fill: {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF0070C0' },
          },
          numFmt: '#,##0.00',
        };
      }
    });

    // Set column widths
    worksheet.columns = [
      { width: 5 }, // #
      { width: 10 }, // Item No.
      { width: 25 }, // Name
      { width: 10 }, // Quantity
      { width: 10 }, // UoM Code
      { width: 12 }, // Unit Price
      { width: 18 }, // Price Before Discount
      { width: 12 }, // Discount %
      { width: 12 }, // Discount
      { width: 18 }, // Price After Discount
      { width: 15 }, // Footer Discount
      { width: 12 }, // Total
    ];

    // Adjust width for customer info columns
    worksheet.getColumn(1).width = 20;
    worksheet.getColumn(2).width = 30;
    worksheet.getColumn(6).width = 20;
    worksheet.getColumn(7).width = 15;

    const buffer = await workbook.xlsx.writeBuffer();
    const data = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  }

  ////////////RETURN REQUEST/////////////
  async excelRecordSalesReturn(modelData: any, page: string): Promise<void> {
    console.log('returnmodelData', modelData);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Sales Return');

    // Styles
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16, color: { argb: 'FF000000' } },
      alignment: { horizontal: 'center' as const },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'f2f2f2' },
      },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      alignment: { horizontal: 'left' as const },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      font: { color: { argb: 'FF000000' } },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
      alignment: {
        horizontal: 'left' as const,
        vertical: 'middle' as const,
      },
    };

    const numberCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: {
        horizontal: 'right' as const,
        vertical: 'middle' as const,
      },
      numFmt: '#,##0.00',
    };

    const commentStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: { vertical: 'top', wrapText: true },
    };

    // 1. Main Title
    const titleRow = worksheet.addRow(['SALES RETURN']);
    titleRow.height = 25;
    worksheet.mergeCells('A1:J1');
    titleRow.getCell(1).style = titleStyle;

    // 2. Header Information
    const headerTitleRow = worksheet.addRow([
      'Customer Information',
      '',
      '',
      '',
      '',
      'Return Information',
    ]);
    headerTitleRow.height = 20;
    worksheet.mergeCells(`A${headerTitleRow.number}:E${headerTitleRow.number}`);
    worksheet.mergeCells(`F${headerTitleRow.number}:K${headerTitleRow.number}`);
    headerTitleRow.getCell(1).style = sectionTitleStyle;
    headerTitleRow.getCell(6).style = sectionTitleStyle;

    // Customer Data (Left Side - Columns A-B)
    const customerData = [
      ['Customer', modelData.customer?.code || ''],
      ['Name', modelData.customer?.name || ''],
      ['Contact Person', modelData.ContactPersonName || ''],
      ['Customer Ref No.', modelData.customer_ref_no || ''],
      ['Project Code', modelData.bp_project?.code || ''],
      ['Narration', modelData.narration || ''],
      ['Currency Type', modelData.currency_type || ''],
      ['Branch', modelData.BranchName || ''],
      [
        'Currency / Rate',
        `${modelData.CurrencyName} / ${modelData.exchange_rate}` || '',
      ],
      ['Comments', modelData.remarks || ''],
    ];

    // Return Data (Right Side - Columns F-G)
    const returnData = [
      ['Return No', modelData.return_no || ''],
      ['Status', modelData.status || ''],
      [
        'Document Date',
        modelData.return_date
          ? new Date(modelData.return_date).toLocaleDateString()
          : '',
      ],
      [
        'Posting Date',
        modelData.posting_date
          ? new Date(modelData.posting_date).toLocaleDateString()
          : '',
      ],
      [
        'Due Date',
        modelData.due_date
          ? new Date(modelData.due_date).toLocaleDateString()
          : '',
      ],
      ['Payment Terms', modelData.PaymentName || ''],
      ['Reason', modelData.reason?.name || ''],
      ['Exchange Rate', modelData.exchange_rate || ''],
    ];

    const maxRows = Math.max(customerData.length, returnData.length);

    for (let i = 0; i < maxRows; i++) {
      const rowNum = headerTitleRow.number + 1 + i;

      // Customer Data (Left side - Columns A-B)
      if (i < customerData.length) {
        worksheet.getCell(`A${rowNum}`).value = customerData[i][0];
        worksheet.getCell(`B${rowNum}`).value = customerData[i][1];

        worksheet.getCell(`A${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };
        worksheet.getCell(`B${rowNum}`).style = cellStyle;
      }

      // Return Data (Right side - Columns F-G)
      if (i < returnData.length) {
        worksheet.getCell(`F${rowNum}`).value = returnData[i][0];
        worksheet.getCell(`G${rowNum}`).value = returnData[i][1];

        worksheet.getCell(`F${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };
        worksheet.getCell(`G${rowNum}`).style = cellStyle;
      }
    }

    // 3. Items Section
    worksheet.addRow([]);

    const itemsTitleRow = worksheet.addRow(['Items']);
    itemsTitleRow.height = 20;
    worksheet.mergeCells(`A${itemsTitleRow.number}:U${itemsTitleRow.number}`);
    itemsTitleRow.getCell(1).style = sectionTitleStyle;

    const itemsHeader = worksheet.addRow([
      'Item No.',
      'Name',
      'Quantity',
      'UoM Code',
      'Unit Price',
      'Price Before Discount',
      'Discount %',
      'Discount',
      'Price After Discount',
      'Total(LC)',
      'Tax Code',
      'Tax value',
      'Warehouse',
      'Department',
      'Employee',
      'Site',
      'Cost Center',
      'Remarks',
      'Line Status',
      'Open Qty',
      'Item Cost',
    ]);

    itemsHeader.eachCell((cell) => {
      cell.style = headerStyle;
    });

    // Items Data
    const validItems = modelData.items?.filter((item: any) => item.item_id);

    validItems?.forEach((item: any, index: number) => {
      const row = worksheet.addRow([
        item.item_no || '',

        item.item_name || '',

        item.quantity || '',

        item.uom_name || item.uom_code || '',

        item.unit_price || '',

        item.sub_total || '',

        item.discount_percent || '',

        item.discount || '',

        item.total_after_discount || '',

        item.total || '',

        item.tax_name || '',

        item.tax_amount || '',

        item.warehouse_code && item.warehouse_name
          ? `${item.warehouse_code} - ${item.warehouse_name}`
          : item.warehouse_name || '',

        modelData.buyer?.department_id
          ? `${modelData.buyer.department_id}`
          : modelData.buyer?.emp_code
            ? ` ${modelData.buyer.emp_code}`
            : '',

        modelData.buyer?.name || '',

        modelData.BranchName || '',

        item.cost_center_id || '',

        item.remarks || '',

        item.status === 1 ? 'Active' : 'Inactive',

        item.remaining_qty || item.quantity || '',

        item.item_cost || '',
      ]);
      // Format number columns
      [3, 5, 7, 11].forEach((colNum) => {
        if (row.getCell(colNum).value) {
          row.getCell(colNum).numFmt = '#,##0.00';
        }
      });

      row.eachCell((cell) => {
        cell.style = cellStyle;
      });
    });

    // 4. Summary Section
    worksheet.addRow([]);

    const summaryTitleRow = worksheet.addRow(['Summary']);
    summaryTitleRow.height = 20;
    worksheet.mergeCells(
      `A${summaryTitleRow.number}:K${summaryTitleRow.number}`,
    );
    summaryTitleRow.getCell(1).style = sectionTitleStyle;

    // Summary data
    const summaryData = [
      ['Remarks', modelData.remarks || ''],
      ['Total Before Discount', modelData.sub_total || ''],
      ['Discount', modelData.discount || ''],
      ['Tax', modelData.tax || ''],
      ['Total', modelData.total || ''],
    ];

    const startRow = itemsTitleRow.number + 3 + validItems.length + 2;

    // Add summary data
    summaryData.forEach(([label, value], index) => {
      const rowNum = startRow + index;

      if (label === 'Remarks') {
        worksheet.getCell(`A${rowNum}`).value = label;
        worksheet.getCell(`B${rowNum}`).value = value;
        worksheet.mergeCells(`B${rowNum}:D${rowNum}`);

        // Apply style with border to label cell (A)
        worksheet.getCell(`A${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
          border: {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' },
          },
        };

        // Apply style with border to merged value cell (B-D)
        worksheet.getCell(`B${rowNum}`).style = {
          ...cellStyle,
          alignment: { wrapText: true, vertical: 'top' },
          border: {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' },
          },
        };
      } else {
        worksheet.getCell(`F${rowNum}`).value = label;
        worksheet.getCell(`G${rowNum}`).value = value;

        // Apply style with border to label cell (F)
        worksheet.getCell(`F${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
          border: {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' },
          },
        };

        // Apply style with border to value cell (G)
        worksheet.getCell(`G${rowNum}`).style = {
          ...cellStyle,
          numFmt: '#,##0.00',
          alignment: { horizontal: 'right' as const },
          border: {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' },
          },
        };

        // Highlight the "Total" row
        if (label === 'Total') {
          worksheet.getCell(`F${rowNum}`).style = {
            ...cellStyle,
            font: { bold: true, color: { argb: 'FFFFFFFF' } },
            fill: {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FF0070C0' },
            },
            border: {
              top: { style: 'thin' },
              left: { style: 'thin' },
              bottom: { style: 'thin' },
              right: { style: 'thin' },
            },
          };
          worksheet.getCell(`G${rowNum}`).style = {
            ...cellStyle,
            font: { bold: true, color: { argb: 'FFFFFFFF' } },
            fill: {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FF0070C0' },
            },
            numFmt: '#,##0.00',
            alignment: { horizontal: 'right' as const },
            border: {
              top: { style: 'thin' },
              left: { style: 'thin' },
              bottom: { style: 'thin' },
              right: { style: 'thin' },
            },
          };
        }
      }
    });

    // Set column widths
    worksheet.columns = [
      { width: 10 }, // Item No.
      { width: 25 }, // Name
      { width: 10 }, // Quantity
      { width: 10 }, // UoM Code
      { width: 12 }, // Unit Price
      { width: 20 }, // COG Distribution Rule
      { width: 12 }, // Discount
      { width: 20 }, // Distribution Rule
      { width: 12 }, // Tax Code
      { width: 20 }, // Remarks
      { width: 12 }, // Total
    ];

    // Adjust width for header info columns
    worksheet.getColumn(1).width = 15;
    worksheet.getColumn(2).width = 20;
    worksheet.getColumn(4).width = 15;
    worksheet.getColumn(5).width = 20;

    const buffer = await workbook.xlsx.writeBuffer();
    const data = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  }

  //////////////////////SALES INOVICE///////////////////////

  async excelRecordSalesInvoice(modelData: any, page: string): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Sales Invoice');

    // Styles
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16, color: { argb: 'FF000000' } },
      alignment: { horizontal: 'center' as const },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'f2f2f2' },
      },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      alignment: { horizontal: 'left' as const },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      font: { color: { argb: 'FF000000' } },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
      alignment: {
        horizontal: 'left' as const,
        vertical: 'middle' as const,
      },
    };

    const numberCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: {
        horizontal: 'right' as const,
        vertical: 'middle' as const,
      },
      numFmt: '#,##0.00',
    };

    // 1. Main Title
    const titleRow = worksheet.addRow(['SALES INVOICE']);
    titleRow.height = 25;
    worksheet.mergeCells('A1:J1');
    titleRow.getCell(1).style = titleStyle;

    // 2. Header Information
    const headerTitleRow = worksheet.addRow([
      'Invoice Information',
      '',
      '',
      '',
      '',
      '',
    ]);
    headerTitleRow.height = 20;
    worksheet.mergeCells(`A${headerTitleRow.number}:K${headerTitleRow.number}`);
    headerTitleRow.getCell(1).style = sectionTitleStyle;

    // Header Data - arranged in the exact order you specified
    const headerData = [
      ['Customer', modelData.customer?.name || ''],

      ['Invoice No', modelData.invoice_no || ''],
      ['Name', modelData.name || ''],
      ['Status', modelData.status || ''],
      ['Contact Person', modelData.contact_person?.name || ''],
      [
        'Document Date',
        modelData.invoice_date
          ? new Date(modelData.invoice_date).toLocaleDateString()
          : '',
      ],
      ['Customer Ref No.', modelData.customer_ref_no || ''],
      [
        'Posting Date',
        modelData.posting_date
          ? new Date(modelData.posting_date).toLocaleDateString()
          : '',
      ],
      ['Payment Terms', modelData.PaymentName || ''],
      [
        'Due Date',
        modelData.due_date
          ? new Date(modelData.due_date).toLocaleDateString()
          : '',
      ],
      ['Project Code', modelData.bp_project?.code || ''],
      ['Type', modelData.sales_type || ''],
      ['Project Name', modelData.bp_project?.name || ''],
      ['Currency Type', modelData.currency_type || ''],
      ['Branch', modelData.BranchName || ''],
      [
        'Currency / Rate',
        `${modelData.CurrencyName} / ${modelData.exchange_rate}` || '',
      ],
      ['Comments', modelData.remarks || ''],
    ];

    // Add header data in 2 columns
    headerData.forEach(([label, value], index) => {
      const rowNum = 3 + Math.floor(index / 2);
      const colNum = index % 2 === 0 ? 1 : 4;

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).value =
        label;
      worksheet.getCell(
        `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
      ).value = value;

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).style =
        { ...cellStyle, font: { bold: true } };
      worksheet.getCell(
        `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
      ).style = cellStyle;
    });

    // 3. Items Section
    worksheet.addRow([]);

    const itemsTitleRow = worksheet.addRow(['Items']);
    itemsTitleRow.height = 20;
    worksheet.mergeCells(`A${itemsTitleRow.number}:U${itemsTitleRow.number}`);
    itemsTitleRow.getCell(1).style = sectionTitleStyle;

    const itemsHeader = worksheet.addRow([
      'Item No.',
      'Name',
      'Quantity',
      'UoM Code',
      'Unit Price',
      'Price Before Discount',
      'Discount %',
      'Discount',
      'Price After Discount',
      'Total(LC)',
      'Tax Code',
      'Tax value',
      'Warehouse',
      'Department',
      'Employee',
      'Site',
      'Cost Center',
      'Remarks',
      'Line Status',
      'Open Qty',
      'Item Cost',
    ]);

    itemsHeader.eachCell((cell) => {
      cell.style = headerStyle;
    });

    // Items Data
    const validItems = modelData.items?.filter((item: any) => item.item_id);

    validItems?.forEach((item: any, index: number) => {
      const row = worksheet.addRow([
        // 1. Item No.
        item.item_no || '',
        // 2. Name
        item.item_name || '',
        // 3. Quantity
        item.quantity || '',
        // 4. UoM Code
        item.uom_name || item.uom_code || '',
        // 5. Unit Price
        item.unit_price || '',
        // 6. Price Before Discount
        item.sub_total || '',
        // 7. Discount %
        item.discount_percent || '',
        // 8. Discount
        item.discount || '',
        // 9. Price After Discount
        item.total_after_discount || '',
        // 10. Total(LC)
        item.total || '',
        // 11. Tax Code
        item.tax_name || '',
        // 12. Tax value
        item.tax_amount || '',
        // 13. Warehouse
        item.warehouse_code && item.warehouse_name
          ? `${item.warehouse_code} - ${item.warehouse_name}`
          : item.warehouse_name || '',
        // 14. Department
        modelData.owner?.department_id
          ? `Dept ${modelData.owner.department_id}`
          : modelData.buyer?.department_id
            ? `Dept ${modelData.buyer.department_id}`
            : 'Sales Department',
        // 15. Employee
        modelData.sales_emp_id
          ? `Employee ${modelData.sales_emp_id}`
          : modelData.owner?.name || '',
        // 16. Site
        modelData.bp_project?.name || modelData.BranchName || '',
        // 17. Cost Center
        item.cost_center_id || '',
        // 18. Remarks
        item.remarks || '',
        // 19. Line Status
        item.status === 1 ? 'Active' : 'Inactive',
        // 20. Open Qty
        item.remaining_qty || item.quantity || '',
        // 21. Item Cost
        item.item_cost || '',
      ]);

      [3, 5, 6, 7, 8, 9, 10, 12, 21].forEach((colNum) => {
        const cell = row.getCell(colNum);
        const cellValue = cell.value;

        if (cellValue !== null && cellValue !== undefined && cellValue !== '') {
          const numValue = Number(cellValue);
          if (!isNaN(numValue)) {
            cell.numFmt = '#,##0.00';
            cell.style = numberCellStyle;
          } else {
            cell.style = cellStyle;
          }
        } else {
          cell.style = cellStyle;
        }
      });

      row.eachCell((cell, colNumber) => {
        if (!cell.style || !cell.style.numFmt) {
          cell.style = cellStyle;
        }
      });
    });

    // 4. Summary Section
    worksheet.addRow([]);

    const summaryTitleRow = worksheet.addRow(['Summary']);
    summaryTitleRow.height = 20;
    worksheet.mergeCells(
      `A${summaryTitleRow.number}:K${summaryTitleRow.number}`,
    );
    summaryTitleRow.getCell(1).style = sectionTitleStyle;

    // Summary data
    const summaryData = [
      ['Remarks', modelData.remarks || ''],
      ['Total Before Discount', modelData.sub_total || ''],
      ['Discount %', modelData.discount_percent || ''],
      ['Discount', modelData.discount || ''],
      ['Tax', modelData.tax || ''],
      ['Round Off', modelData.round_off || ''],
      ['Total', modelData.total || ''],
      ['Balance Amount', modelData.balance_amount || ''],
    ];

    const startRow = itemsTitleRow.number + 3 + (validItems?.length || 0) + 2;

    // Add summary data
    // Add summary data
    summaryData.forEach(([label, value], index) => {
      const rowNum = startRow + index;

      if (label === 'Remarks') {
        worksheet.getCell(`A${rowNum}`).value = label;
        worksheet.getCell(`B${rowNum}`).value = value;
        worksheet.mergeCells(`B${rowNum}:D${rowNum}`);

        // Apply styles to label cell
        worksheet.getCell(`A${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
          border: {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' },
          },
        };

        // Apply styles to merged value cell with full border
        const mergedCell = worksheet.getCell(`B${rowNum}`);
        mergedCell.style = {
          ...cellStyle,
          alignment: { wrapText: true, vertical: 'top' },
          border: {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' },
          },
        };
      } else {
        worksheet.getCell(`F${rowNum}`).value = label;
        worksheet.getCell(`G${rowNum}`).value = value;

        // Apply borders to both cells
        worksheet.getCell(`F${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
          border: {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' },
          },
        };

        worksheet.getCell(`G${rowNum}`).style = {
          ...cellStyle,
          numFmt: '#,##0.00',
          alignment: { horizontal: 'right' as const },
          border: {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' },
          },
        };

        if (label === 'Total' || label === 'Balance Amount') {
          worksheet.getCell(`F${rowNum}`).style = {
            ...cellStyle,
            font: { bold: true, color: { argb: 'FFFFFFFF' } },
            fill: {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FF0070C0' },
            },
            border: {
              top: { style: 'thin' },
              left: { style: 'thin' },
              bottom: { style: 'thin' },
              right: { style: 'thin' },
            },
          };
          worksheet.getCell(`G${rowNum}`).style = {
            ...cellStyle,
            font: { bold: true, color: { argb: 'FFFFFFFF' } },
            fill: {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FF0070C0' },
            },
            numFmt: '#,##0.00',
            alignment: { horizontal: 'right' as const },
            border: {
              top: { style: 'thin' },
              left: { style: 'thin' },
              bottom: { style: 'thin' },
              right: { style: 'thin' },
            },
          };
        }
      }
    });

    const columnWidths = [
      { width: 12 }, // Item No.
      { width: 25 }, // Name
      { width: 10 }, // Quantity
      { width: 10 }, // UoM Code
      { width: 12 }, // Unit Price
      { width: 20 }, // Price Before Discount
      { width: 12 }, // Discount %
      { width: 12 }, // Discount
      { width: 20 }, // Price After Discount
      { width: 12 }, // Total(LC)
      { width: 12 }, // Tax Code
      { width: 12 }, // Tax value
      { width: 20 }, // Warehouse
      { width: 15 }, // Department
      { width: 20 }, // Employee
      { width: 15 }, // Site
      { width: 15 }, // Cost Center
      { width: 20 }, // Remarks
      { width: 12 }, // Line Status
      { width: 10 }, // Open Qty
      { width: 12 }, // Item Cost
    ];

    worksheet.columns = columnWidths;

    worksheet.getColumn(1).width = 15;
    worksheet.getColumn(2).width = 20;
    worksheet.getColumn(4).width = 15;
    worksheet.getColumn(5).width = 20;

    const buffer = await workbook.xlsx.writeBuffer();
    const data = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  }

  ////////////SALES CREDIT MEMO/////////////
  async excelRecordSalesCredit(modelData: any, page: string): Promise<void> {
    console.log('salesCreditModelData', modelData);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Sales Credit Memo');

    // Styles
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16, color: { argb: 'FF000000' } },
      alignment: { horizontal: 'center' as const },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'f2f2f2' },
      },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      alignment: { horizontal: 'left' as const },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      font: { color: { argb: 'FF000000' } },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
      alignment: {
        horizontal: 'left' as const,
        vertical: 'middle' as const,
      },
    };

    const numberCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: {
        horizontal: 'right' as const,
        vertical: 'middle' as const,
      },
      numFmt: '#,##0.00',
    };

    const commentStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: { vertical: 'top', wrapText: true },
    };

    // Helper function to format number cells safely
    const formatNumberCell = (
      cell: ExcelJS.Cell,
      style: Partial<ExcelJS.Style>,
    ) => {
      if (
        cell.value === null ||
        cell.value === undefined ||
        cell.value === ''
      ) {
        cell.style = cellStyle;
        return;
      }

      const num = Number(cell.value);
      if (!isNaN(num)) {
        cell.numFmt = '#,##0.00';
        cell.style = style;
      } else {
        cell.style = cellStyle;
      }
    };

    // 1. Main Title
    const titleRow = worksheet.addRow(['SALES CREDIT MEMO']);
    titleRow.height = 25;
    worksheet.mergeCells('A1:J1');
    titleRow.getCell(1).style = titleStyle;

    // 2. Header Information
    // 2. Header Information
    const headerTitleRow = worksheet.addRow([
      'Customer Information',
      '',
      '',
      '',
      '',
      'Credit Memo Information',
    ]);
    headerTitleRow.height = 20;
    worksheet.mergeCells(`A${headerTitleRow.number}:E${headerTitleRow.number}`);
    worksheet.mergeCells(`F${headerTitleRow.number}:K${headerTitleRow.number}`);
    headerTitleRow.getCell(1).style = sectionTitleStyle;
    headerTitleRow.getCell(6).style = sectionTitleStyle;

    // Customer Data (Left Side - Columns A-B)
    const customerData = [
      ['Customer', modelData.customer?.code || ''],
      ['Name', modelData.customer?.name || ''],
      ['Contact Person', modelData.contact_person?.name || ''],
      ['Customer Ref No.', modelData.customer_ref_no || ''],
      ['Project Code', modelData.bp_project?.code || ''],
      ['Narration', modelData.remarks || ''],
      ['Currency Type', modelData.currency_type || ''],
      [
        'Currency / Rate',
        `${modelData.CurrencyName} / ${modelData.exchange_rate}` || '',
      ],
      ['Comments', modelData.remarks || ''],
      ['Branch', modelData.BranchName || ''],
    ];

    // Credit Memo Data (Right Side - Columns F-G)
    const creditMemoData = [
      ['Credit No', modelData.credit_no || ''],
      ['Status', modelData.status || ''],
      [
        'Document Date',
        modelData.credit_date
          ? new Date(modelData.credit_date).toLocaleDateString()
          : '',
      ],
      [
        'Posting Date',
        modelData.posting_date
          ? new Date(modelData.posting_date).toLocaleDateString()
          : '',
      ],
      [
        'Due Date',
        modelData.due_date
          ? new Date(modelData.due_date).toLocaleDateString()
          : 'mm/dd/yyyy',
      ],
      ['Payment Terms', modelData.payment_terms?.name || ''],
      ['Reason', modelData.reason?.name || ''],
      ['Exchange Rate', modelData.exchange_rate || ''],
    ];

    const maxRows = Math.max(customerData.length, creditMemoData.length);

    for (let i = 0; i < maxRows; i++) {
      const rowNum = headerTitleRow.number + 1 + i;

      // Customer Data (Left side - Columns A-B)
      if (i < customerData.length) {
        worksheet.getCell(`A${rowNum}`).value = customerData[i][0];
        worksheet.getCell(`B${rowNum}`).value = customerData[i][1];

        worksheet.getCell(`A${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };
        worksheet.getCell(`B${rowNum}`).style = cellStyle;
      }

      // Credit Memo Data (Right side - Columns F-G)
      if (i < creditMemoData.length) {
        worksheet.getCell(`F${rowNum}`).value = creditMemoData[i][0];
        worksheet.getCell(`G${rowNum}`).value = creditMemoData[i][1];

        worksheet.getCell(`F${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };
        worksheet.getCell(`G${rowNum}`).style = cellStyle;
      }
    }

    // 3. Items Section
    worksheet.addRow([]);

    const itemsTitleRow = worksheet.addRow(['Items']);
    itemsTitleRow.height = 20;
    worksheet.mergeCells(`A${itemsTitleRow.number}:U${itemsTitleRow.number}`);
    itemsTitleRow.getCell(1).style = sectionTitleStyle;

    const itemsHeader = worksheet.addRow([
      'Item No.',
      'Name',
      'Quantity',
      'UoM Code',
      'Unit Price',
      'Price Before Discount',
      'Discount %',
      'Discount',
      'Price After Discount',
      'Total(LC)',
      'Tax Code',
      'Tax value',
      'Warehouse',
      'Department',
      'Employee',
      'Site',
      'Cost Center',
      'Remarks',
      'Line Status',
      'Open Qty',
      'Item Cost',
    ]);

    itemsHeader.eachCell((cell) => {
      cell.style = headerStyle;
    });

    // Items Data
    const validItems = modelData.items?.filter((item: any) => item.item_id);

    validItems?.forEach((item: any, index: number) => {
      const row = worksheet.addRow([
        // 1. Item No.
        item.item_no || '',
        // 2. Name
        item.item_name || '',
        // 3. Quantity
        item.quantity || '',
        // 4. UoM Code
        item.uom_name || item.uom_code || '',
        // 5. Unit Price
        item.unit_price || '',
        // 6. Price Before Discount
        item.sub_total || '',
        // 7. Discount %
        item.discount_percent || '',
        // 8. Discount
        item.discount || '',
        // 9. Price After Discount
        item.total_after_discount || '',
        // 10. Total(LC)
        item.total || '',
        // 11. Tax Code
        item.tax_name || '',
        // 12. Tax value
        item.tax_amount || '',
        // 13. Warehouse
        item.warehouse_code && item.warehouse_name
          ? `${item.warehouse_code} - ${item.warehouse_name}`
          : item.warehouse_name || '',
        // 14. Department
        modelData.owner?.department_id
          ? `Dept ${modelData.owner.department_id}`
          : modelData.buyer?.department_id
            ? `Dept ${modelData.buyer.department_id}`
            : 'Sales Department',
        // 15. Employee
        modelData.sales_emp_id
          ? `Employee ${modelData.sales_emp_id}`
          : modelData.owner?.name || '',
        // 16. Site
        modelData.BranchName || modelData.customer?.name || '',
        // 17. Cost Center
        item.cost_center_id || '',
        // 18. Remarks
        item.remarks || '',
        // 19. Line Status
        item.status === 1 ? 'Active' : 'Inactive',
        // 20. Open Qty
        item.remaining_qty || item.quantity || '',
        // 21. Item Cost
        item.item_cost || '',
      ]);

      // Add border to all cells in the row
      row.eachCell((cell, colNumber) => {
        // Define which columns should have number formatting (3, 5, 6, 7, 8, 9, 10, 12, 21)
        const numberColumns = [3, 5, 6, 7, 8, 9, 10, 12, 21];

        if (numberColumns.includes(colNumber)) {
          // Apply number formatting and border
          formatNumberCell(cell, {
            ...numberCellStyle,
            border: {
              top: { style: 'thin' },
              left: { style: 'thin' },
              bottom: { style: 'thin' },
              right: { style: 'thin' },
            },
          });
        } else {
          // Apply regular cell style with border
          cell.style = {
            ...cellStyle,
            border: {
              top: { style: 'thin' },
              left: { style: 'thin' },
              bottom: { style: 'thin' },
              right: { style: 'thin' },
            },
          };
        }
      });
    });

    // 4. Summary Section
    worksheet.addRow([]);

    const summaryTitleRow = worksheet.addRow(['Summary']);
    summaryTitleRow.height = 20;
    worksheet.mergeCells(
      `A${summaryTitleRow.number}:K${summaryTitleRow.number}`,
    );
    summaryTitleRow.getCell(1).style = sectionTitleStyle;

    // Summary data
    const summaryData = [
      ['Remarks', modelData.remarks || ''],
      ['Total Before Discount', modelData.sub_total || ''],
      ['Discount %', modelData.discount_percent || ''],
      ['Discount', modelData.discount || ''],
      ['Tax', modelData.tax || ''],
      ['Round Off', modelData.round_off || ''],
      ['Total', modelData.total || ''],
      ['Balance Amount', modelData.balance_amount || ''],
    ];

    const validItemsLength = validItems?.length || 0;
    const startRow = itemsTitleRow.number + 3 + validItemsLength + 2;

    summaryData.forEach(([label, value], index) => {
      const rowNum = startRow + index;

      if (label === 'Remarks') {
        worksheet.getCell(`A${rowNum}`).value = label;
        worksheet.getCell(`B${rowNum}`).value = value;
        worksheet.mergeCells(`B${rowNum}:D${rowNum}`);

        worksheet.getCell(`A${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };
        worksheet.getCell(`B${rowNum}`).style = {
          ...cellStyle,
          alignment: { wrapText: true, vertical: 'top' },
        };
      } else {
        worksheet.getCell(`F${rowNum}`).value = label;
        worksheet.getCell(`G${rowNum}`).value = value;

        worksheet.getCell(`F${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };
        formatNumberCell(worksheet.getCell(`G${rowNum}`), {
          ...cellStyle,
          alignment: { horizontal: 'right' as const },
        });

        if (label === 'Total' || label === 'Balance Amount') {
          worksheet.getCell(`F${rowNum}`).style = {
            ...cellStyle,
            font: { bold: true, color: { argb: 'FFFFFFFF' } },
            fill: {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FF0070C0' },
            },
          };
          worksheet.getCell(`G${rowNum}`).style = {
            ...cellStyle,
            font: { bold: true, color: { argb: 'FFFFFFFF' } },
            fill: {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FF0070C0' },
            },
            numFmt: '#,##0.00',
            alignment: { horizontal: 'right' as const },
          };
        }
      }
    });

    const columnWidths = [
      { width: 12 }, // Item No.
      { width: 25 }, // Name
      { width: 10 }, // Quantity
      { width: 10 }, // UoM Code
      { width: 12 }, // Unit Price
      { width: 20 }, // Price Before Discount
      { width: 12 }, // Discount %
      { width: 12 }, // Discount
      { width: 20 }, // Price After Discount
      { width: 12 }, // Total(LC)
      { width: 12 }, // Tax Code
      { width: 12 }, // Tax value
      { width: 20 }, // Warehouse
      { width: 15 }, // Department
      { width: 20 }, // Employee
      { width: 15 }, // Site
      { width: 15 }, // Cost Center
      { width: 20 }, // Remarks
      { width: 12 }, // Line Status
      { width: 10 }, // Open Qty
      { width: 12 }, // Item Cost
    ];

    worksheet.columns = columnWidths;

    worksheet.getColumn(1).width = 15;
    worksheet.getColumn(2).width = 20;
    worksheet.getColumn(4).width = 15;
    worksheet.getColumn(5).width = 20;

    const buffer = await workbook.xlsx.writeBuffer();
    const data = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  }

  ////////////SALES ADVANCE PAYMENT/////////////
  async excelRecordSalesAdvPay(modelData: any, page: string): Promise<void> {
    console.log('salesAdvPayModelData', modelData);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Sales Advance Payment');

    // Styles
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16, color: { argb: 'FF000000' } },
      alignment: { horizontal: 'center' as const },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'f2f2f2' },
      },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      alignment: { horizontal: 'left' as const },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FF000000' } },
      fill: {
        type: 'pattern' as const,
        pattern: 'solid' as const,
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      font: { color: { argb: 'FF000000' } },
      border: {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
      },
      alignment: {
        horizontal: 'left' as const,
        vertical: 'middle' as const,
      },
    };

    const numberCellStyle: Partial<ExcelJS.Style> = {
      ...cellStyle,
      alignment: {
        horizontal: 'right' as const,
        vertical: 'middle' as const,
      },
      numFmt: '#,##0.00',
    };

    const formatNumberCell = (
      cell: ExcelJS.Cell,
      style: Partial<ExcelJS.Style>,
    ) => {
      if (
        cell.value === null ||
        cell.value === undefined ||
        cell.value === ''
      ) {
        cell.style = cellStyle;
        return;
      }

      const num = Number(cell.value);
      if (!isNaN(num)) {
        cell.numFmt = '#,##0.00';
        cell.style = style;
      } else {
        cell.style = cellStyle;
      }
    };

    // 1. Main Title
    const titleRow = worksheet.addRow(['SALES ADVANCE PAYMENT']);
    titleRow.height = 25;
    worksheet.mergeCells('A1:J1');
    titleRow.getCell(1).style = titleStyle;

    // 2. Header Information
    const headerTitleRow = worksheet.addRow([
      'Advance Payment Information',
      '',
      '',
      '',
      '',
      '',
    ]);
    headerTitleRow.height = 20;
    worksheet.mergeCells(`A${headerTitleRow.number}:K${headerTitleRow.number}`);
    headerTitleRow.getCell(1).style = sectionTitleStyle;

    // Header Data

    const headerData = [
      ['Customer', modelData.customer?.code || ''],
      ['Advance Payment No', modelData.invoice_no || ''],
      ['Name', modelData.name || modelData.customer?.name || ''],
      ['Status', modelData.status || ''],
      ['Contact Person', modelData.customer?.contactPersons?.[0]?.name || ''],
      [
        'Document Date',
        modelData.invoice_date
          ? new Date(modelData.invoice_date).toLocaleDateString()
          : '',
      ],
      ['Customer Ref No.', modelData.customer_ref_no || ''],
      [
        'Posting Date',
        modelData.posting_date
          ? new Date(modelData.posting_date).toLocaleDateString()
          : '',
      ],
      [
        'Due Date',
        modelData.due_date
          ? new Date(modelData.due_date).toLocaleDateString()
          : '',
      ],
      [
        'Payment Terms',
        modelData.payment_term_id ? ` ${modelData.payment_term_id}` : '',
      ],
      ['Project Code', modelData.bp_project?.code || ''],
      ['Type', ''],
      ['Project Name', modelData.bp_project?.name || ''],
      ['Currency Type', modelData.currency_type || ''],
      ['Branch', modelData.branch_id ? ` ${modelData.branch_id}` : ''],
      [
        'Currency / Rate',
        `${modelData.CurrencyName} / ${modelData.exchange_rate}` || '',
      ],
      ['Exchange Rate', modelData.exchange_rate || ''],
      ['Comments', modelData.narration || ''],
    ];
    // Add header data
    headerData.forEach(([label, value], index) => {
      const rowNum = 3 + Math.floor(index / 2);
      const colNum = index % 2 === 0 ? 1 : 4;

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).value =
        label;
      worksheet.getCell(
        `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
      ).value = value;

      worksheet.getCell(`${String.fromCharCode(64 + colNum)}${rowNum}`).style =
        { ...cellStyle, font: { bold: true } };

      // Format number cells in header
      if (label === 'Down Payment Amount' || label === 'Down Payment %') {
        const cell = worksheet.getCell(
          `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
        );
        formatNumberCell(cell, cellStyle);
      } else {
        worksheet.getCell(
          `${String.fromCharCode(64 + colNum + 1)}${rowNum}`,
        ).style = cellStyle;
      }
    });

    // 3. Items Section
    worksheet.addRow([]);

    const itemsTitleRow = worksheet.addRow(['Items']);
    itemsTitleRow.height = 20;

    worksheet.mergeCells(`A${itemsTitleRow.number}:T${itemsTitleRow.number}`);
    itemsTitleRow.getCell(1).style = sectionTitleStyle;

    const itemsHeader = worksheet.addRow([
      'Item No.',
      'Name',
      'Quantity',
      'UoM Code',
      'Unit Price',
      'Price Before Discount',
      'Discount %',
      'Discount',
      'Price After Discount',
      'Total(LC)',
      'Tax Code',
      'Tax value',
      'Warehouse',
      'Department',
      'Employee',
      'Site',
      'Cost Center',
      'Remarks',
      'Line Status',
      'Open Qty',
    ]);

    itemsHeader.eachCell((cell) => {
      cell.style = headerStyle;
    });

    // Items Data
    const validItems = modelData.items?.filter((item: any) => item.item_id);

    validItems?.forEach((item: any, index: number) => {
      const row = worksheet.addRow([
        // 1. Item No.
        item.item_no || '',
        // 2. Name
        item.item_name || '',
        // 3. Quantity
        item.quantity || '',
        // 4. UoM Code
        item.uom_name || item.uom_code || '',
        // 5. Unit Price
        item.unit_price || '',
        // 6. Price Before Discount
        item.sub_total || '',
        // 7. Discount %
        item.discount_percent || '',
        // 8. Discount
        item.discount || '',
        // 9. Price After Discount
        item.total_after_discount || '',
        // 10. Total(LC)
        item.total || '',
        // 11. Tax Code
        item.tax_name || '',
        // 12. Tax value
        item.tax_amount || '',
        // 13. Warehouse
        item.warehouse_code && item.warehouse_name
          ? `${item.warehouse_code} - ${item.warehouse_name}`
          : item.warehouse_name || '',
        // 14. Department
        modelData.owner?.department_id
          ? `Dept ${modelData.owner.department_id}`
          : modelData.buyer?.department_id
            ? `Dept ${modelData.buyer.department_id}`
            : 'Sales Department',
        // 15. Employee
        modelData.sales_emp_id
          ? `Employee ${modelData.sales_emp_id}`
          : modelData.owner?.name || '',
        // 16. Site
        modelData.BranchName || modelData.customer?.name || '',
        // 17. Cost Center
        item.cost_center_id || '',
        // 18. Remarks
        item.remarks || '',
        // 19. Line Status
        item.status ? 'Active' : 'Inactive',
        // 20. Open Qty
        item.remaining_qty || item.quantity || '',
      ]);

      // Format number columns safely

      [3, 5, 6, 7, 8, 9, 10, 12].forEach((colNum) => {
        formatNumberCell(row.getCell(colNum), numberCellStyle);
      });

      // Apply cellStyle to remaining cells
      row.eachCell((cell, colNumber) => {
        if (!cell.style) {
          cell.style = cellStyle;
        }
      });
    });

    // 4. Summary Section
    worksheet.addRow([]);

    const summaryTitleRow = worksheet.addRow(['Summary']);
    summaryTitleRow.height = 20;
    worksheet.mergeCells(
      `A${summaryTitleRow.number}:K${summaryTitleRow.number}`,
    );
    summaryTitleRow.getCell(1).style = sectionTitleStyle;

    const summaryData = [
      ['Remarks', modelData.remarks || ''],
      ['Total Before Discount', modelData.sub_total || ''],
      ['Discount %', modelData.discount_percent || ''],
      ['Discount', modelData.discount || ''],
      ['Tax', modelData.tax || ''],
      ['Round Off', modelData.round_off || ''],
      ['Total', modelData.total || ''],
      [
        'Down Payment %',
        modelData.dbm_percent ? `${modelData.dbm_percent}%` : '',
      ],
      ['Down Payment Amount', modelData.dbm_amount || ''],
      ['Applied Amount', modelData.applied_amount || ''],
      ['Paid Amount', modelData.paid_amount || ''],
      ['Balance Amount', modelData.balance_amount || ''],
    ];

    const validItemsLength = validItems?.length || 0;
    const startRow = itemsTitleRow.number + 3 + validItemsLength + 2;

    summaryData.forEach(([label, value], index) => {
      const rowNum = startRow + index;

      if (label === 'Remarks') {
        worksheet.getCell(`A${rowNum}`).value = label;
        worksheet.getCell(`B${rowNum}`).value = value;
        worksheet.mergeCells(`B${rowNum}:D${rowNum}`);

        worksheet.getCell(`A${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };
        worksheet.getCell(`B${rowNum}`).style = {
          ...cellStyle,
          alignment: { wrapText: true, vertical: 'top' },
        };
      } else {
        worksheet.getCell(`F${rowNum}`).value = label;
        worksheet.getCell(`G${rowNum}`).value = value;

        worksheet.getCell(`F${rowNum}`).style = {
          ...cellStyle,
          font: { bold: true },
        };

        const summaryCell = worksheet.getCell(`G${rowNum}`);
        if (label === 'Down Payment %') {
          summaryCell.style = {
            ...cellStyle,
            alignment: { horizontal: 'right' as const },
          };
        } else {
          formatNumberCell(summaryCell, {
            ...cellStyle,
            alignment: { horizontal: 'right' as const },
          });
        }

        // Highlight important rows
        if (
          label === 'Total' ||
          label === 'Balance Amount' ||
          label === 'Down Payment Amount'
        ) {
          worksheet.getCell(`F${rowNum}`).style = {
            ...cellStyle,
            font: { bold: true, color: { argb: 'FFFFFFFF' } },
            fill: {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FF0070C0' },
            },
          };
          worksheet.getCell(`G${rowNum}`).style = {
            ...cellStyle,
            font: { bold: true, color: { argb: 'FFFFFFFF' } },
            fill: {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FF0070C0' },
            },
            numFmt: label === 'Down Payment %' ? '0.00%' : '#,##0.00',
            alignment: { horizontal: 'right' as const },
          };
        }
      }
    });

    const columnWidths = [
      { width: 12 }, // Item No.
      { width: 25 }, // Name
      { width: 10 }, // Quantity
      { width: 10 }, // UoM Code
      { width: 12 }, // Unit Price
      { width: 20 }, // Price Before Discount
      { width: 12 }, // Discount %
      { width: 12 }, // Discount
      { width: 20 }, // Price After Discount
      { width: 12 }, // Total(LC)
      { width: 12 }, // Tax Code
      { width: 12 }, // Tax value
      { width: 20 }, // Warehouse
      { width: 15 }, // Department
      { width: 20 }, // Employee
      { width: 15 }, // Site
      { width: 15 }, // Cost Center
      { width: 20 }, // Remarks
      { width: 12 }, // Line Status
      { width: 10 }, // Open Qty
    ];

    worksheet.columns = columnWidths;

    worksheet.getColumn(1).width = 18;
    worksheet.getColumn(2).width = 20;
    worksheet.getColumn(4).width = 15;
    worksheet.getColumn(5).width = 20;

    const buffer = await workbook.xlsx.writeBuffer();
    const data = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  }

  /////////// MATERIAL ISSUE ////////////////
  async excelRecordMaterialIssue(context: any, page: string): Promise<void> {
    const { model: modelData, uomList, contactPersons } = context;

    // Get contact person name
    let contactPersonName = '';
    if (modelData.contact_person_id && contactPersons?.length > 0) {
      const person = contactPersons.find(
        (p) => p.id == modelData.contact_person_id,
      );
      contactPersonName = person ? person.first_name : '';
    }

    // If still empty, try to extract from vendor name field
    if (!contactPersonName && modelData.vendor_name) {
      contactPersonName = modelData.vendor_name;
    }

    console.log('Final contact person name:', contactPersonName);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Material Issue');

    // ---------- Styles ----------
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16 },
      alignment: { horizontal: 'center' },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FFFFFFFF' } },
      fill: {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF4472C4' },
      },
      alignment: { horizontal: 'left' },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true },
      fill: {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' },
        bottom: { style: 'thin' },
        left: { style: 'thin' },
        right: { style: 'thin' },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      border: {
        top: { style: 'thin' },
        bottom: { style: 'thin' },
        left: { style: 'thin' },
        right: { style: 'thin' },
      },
    };

    // ---------- 1. Main Title ----------
    const titleRow = worksheet.addRow(['MATERIAL ISSUE']);
    titleRow.height = 25;
    worksheet.mergeCells('A1:L1');
    titleRow.getCell(1).style = titleStyle;

    worksheet.addRow([]);

    // ---------- 2. Header Information ----------
    const headerTitleRow = worksheet.addRow(['Header Information']);
    worksheet.mergeCells(`A3:L3`);
    headerTitleRow.getCell(1).style = sectionTitleStyle;

    // Customer/Vendor/Account Section
    // Helper function to find contact person name

    const headerData = [
      [
        'Name',
        modelData.vendor_name || '',
        'Customer/Vendor Code',
        modelData.vendor_code || '',
      ],
      [
        'Contact Person',
        contactPersonName || '',
        'Issue No',
        modelData.issue_no || '',
      ],
      [
        'Posting Date',
        modelData.posting_date || '',
        'Price List',
        modelData.price_list || '',
      ],
      [
        'Document Date',
        modelData.document_date || '',
        'Ref 1',
        modelData.ref1 || '',
      ],
      ['Ref 2', modelData.ref2 || '', 'Project', modelData.project_name || ''],
      ['Issue Type', modelData.issue_type || ''],
    ];

    headerData.forEach((rowData) => {
      const r = worksheet.addRow(rowData);
      r.eachCell((cell, colIndex) => {
        cell.style = { ...cellStyle };
        if (colIndex === 1 || colIndex === 3) cell.font = { bold: true };
      });
    });

    worksheet.addRow([]);

    // ---------- 3. Items Section ----------
    const itemsTitleRow = worksheet.addRow(['Issued Items Detail']);
    worksheet.mergeCells(`A${itemsTitleRow.number}:N${itemsTitleRow.number}`);
    itemsTitleRow.getCell(1).style = sectionTitleStyle;

    // Headers based on your screenshot
    const itemsHeader = [
      'No',
      'Item No',
      'Item Name',
      'Quantity',
      'UOM',
      'Unit Price',
      'Total',
      'Warehouse',
      'Account Code',
      'Item Cost',
      'Total Stock',
      'Cost Center',
      'Project',
      'Remarks',
    ];

    const headerRow = worksheet.addRow(itemsHeader);
    headerRow.eachCell((cell) => (cell.style = headerStyle));

    // ---------- Items Data ----------
    // ---------- Items Data ----------
    // ADD THE HELPER FUNCTION HERE:
    const getUOMName = (uom_code: any): string => {
      if (uom_code && uomList) {
        const uom = uomList.find((u) => u.id == uom_code);
        return uom ? uom.name : '';
      }
      return '';
    };

    (modelData.items || []).forEach((item: any, index: number) => {
      const row = worksheet.addRow([
        index + 1,
        item.item_no || '', // This is correct - shows "SALES00001"
        item.item_name || '', // This is correct - shows "Sales Item 1"
        parseFloat(item.quantity) || 0,
        getUOMName(item.uom_code) || '', // <-- THIS IS THE KEY CHANGE    parseFloat(item.unit_price) || 0,
        parseFloat(item.total) || 0,
        // Warehouse: Access the nested warehouse object
        item.warehouse
          ? `${item.warehouse.warehouse_code} - ${item.warehouse.warehouse_name}`
          : '',
        // Account Code: Access the nested accounts object
        item.accounts ? item.accounts.account_no : '', // This is the account code
        parseFloat(item.item_cost) || 0,
        parseFloat(item.total_stock) || 0, // Note: This field doesn't exist in your data
        item.cost_center_name || item.cost_center || '',
        item.project_name || item.project || item.projcet_name || '', // Note the typo in API: "projcet_name"
        item.remarks || '',
      ]);

      row.eachCell((cell) => (cell.style = cellStyle));
    });

    worksheet.addRow([]);

    // ---------- 5. Remarks Section ----------
    const remarksTitleRow = worksheet.addRow(['Remarks']);
    worksheet.mergeCells(
      `A${remarksTitleRow.number}:N${remarksTitleRow.number}`,
    );
    remarksTitleRow.getCell(1).style = sectionTitleStyle;

    if (modelData.remarks) {
      const remarksRow = worksheet.addRow([modelData.remarks]);
      worksheet.mergeCells(`A${remarksRow.number}:N${remarksRow.number}`);
      remarksRow.getCell(1).style = cellStyle;
    }

    worksheet.addRow([]);

    // ---------- 6. Journal Remark ----------
    const journalTitleRow = worksheet.addRow(['Journal Remark']);
    worksheet.mergeCells(
      `A${journalTitleRow.number}:N${journalTitleRow.number}`,
    );
    journalTitleRow.getCell(1).style = sectionTitleStyle;

    if (modelData.journal_remark) {
      const journalRow = worksheet.addRow([modelData.journal_remark]);
      worksheet.mergeCells(`A${journalRow.number}:N${journalRow.number}`);
      journalRow.getCell(1).style = cellStyle;
    }

    worksheet.addRow([]);

    // // ---------- 7. Approval Section ----------
    // const approvalRow = worksheet.addRow([]);
    // approvalRow.height = 30;

    // // Prepared By
    // worksheet.mergeCells(`A${approvalRow.number}:D${approvalRow.number}`);
    // worksheet.getCell(`A${approvalRow.number}`).value = "Prepared By:";
    // worksheet.getCell(`A${approvalRow.number}`).style = { ...cellStyle, font: { bold: true } };

    // // Checked By
    // worksheet.mergeCells(`E${approvalRow.number}:H${approvalRow.number}`);
    // worksheet.getCell(`E${approvalRow.number}`).value = "Checked By:";
    // worksheet.getCell(`E${approvalRow.number}`).style = { ...cellStyle, font: { bold: true } };

    // // Approved By
    // worksheet.mergeCells(`I${approvalRow.number}:L${approvalRow.number}`);
    // worksheet.getCell(`I${approvalRow.number}`).value = "Approved By:";
    // worksheet.getCell(`I${approvalRow.number}`).style = { ...cellStyle, font: { bold: true } };

    // // Received By (added for Material Issue)
    // worksheet.mergeCells(`M${approvalRow.number}:N${approvalRow.number}`);
    // worksheet.getCell(`M${approvalRow.number}`).value = "Received By:";
    // worksheet.getCell(`M${approvalRow.number}`).style = { ...cellStyle, font: { bold: true } };

    // // Signature lines
    // const signatureRow = worksheet.addRow([]);
    // signatureRow.height = 20;

    // worksheet.mergeCells(`A${signatureRow.number}:D${signatureRow.number}`);
    // worksheet.getCell(`A${signatureRow.number}`).style = cellStyle;

    // worksheet.mergeCells(`E${signatureRow.number}:H${signatureRow.number}`);
    // worksheet.getCell(`E${signatureRow.number}`).style = cellStyle;

    // worksheet.mergeCells(`I${signatureRow.number}:L${signatureRow.number}`);
    // worksheet.getCell(`I${signatureRow.number}`).style = cellStyle;

    // worksheet.mergeCells(`M${signatureRow.number}:N${signatureRow.number}`);
    // worksheet.getCell(`M${signatureRow.number}`).style = cellStyle;

    // ---------- Column Widths ----------
    worksheet.columns = [
      { width: 6 }, // No
      { width: 15 }, // Item No
      { width: 25 }, // Item Name
      { width: 10 }, // Quantity
      { width: 8 }, // UOM
      { width: 12 }, // Unit Price
      { width: 12 }, // Total
      { width: 20 }, // Warehouse
      { width: 15 }, // Account Code
      { width: 12 }, // Item Cost
      { width: 12 }, // Total Stock
      { width: 15 }, // Cost Center
      { width: 15 }, // Project
      { width: 20 }, // Remarks
    ];

    // ---------- Export Excel ----------
    const buffer = await workbook.xlsx.writeBuffer();
    const fileName = `${page}_${modelData.issue_no || new Date().getTime()}.xlsx`;
    FileSaver.saveAs(new Blob([buffer]), fileName);
  }

  //////////////MATERIAL RECEIPT///////////////
  async excelRecordMaterialReceipt(context: any, page: string): Promise<void> {
    const { model: modelData, uomList, contactPersons } = context;

    // Get contact person name
    let contactPersonName = '';
    if (modelData.contact_person_id && contactPersons?.length > 0) {
      const person = contactPersons.find(
        (p) => p.id == modelData.contact_person_id,
      );
      contactPersonName = person ? person.first_name : '';
    }

    // If still empty, try to extract from vendor name field
    if (!contactPersonName && modelData.vendor_name) {
      contactPersonName = modelData.vendor_name;
    }

    console.log('Final contact person name:', contactPersonName);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Material Receipt');

    // ---------- Styles ----------
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16 },
      alignment: { horizontal: 'center' },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FFFFFFFF' } },
      fill: {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF4472C4' },
      },
      alignment: { horizontal: 'left' },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true },
      fill: {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' },
        bottom: { style: 'thin' },
        left: { style: 'thin' },
        right: { style: 'thin' },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      border: {
        top: { style: 'thin' },
        bottom: { style: 'thin' },
        left: { style: 'thin' },
        right: { style: 'thin' },
      },
    };

    // ---------- 1. Main Title ----------
    const titleRow = worksheet.addRow(['MATERIAL RECEIPT']);
    titleRow.height = 25;
    worksheet.mergeCells('A1:L1');
    titleRow.getCell(1).style = titleStyle;

    worksheet.addRow([]);

    // ---------- 2. Header Information ----------
    const headerTitleRow = worksheet.addRow(['Header Information']);
    worksheet.mergeCells(`A3:L3`);
    headerTitleRow.getCell(1).style = sectionTitleStyle;

    // Helper function to find contact person name
    const getUOMName = (uom_code: any): string => {
      if (uom_code && uomList) {
        const uom = uomList.find((u) => u.id == uom_code);
        return uom ? uom.name : '';
      }
      return '';
    };

    const headerData = [
      [
        'Name',
        modelData.vendor_name || '',
        'Customer/Vendor Code',
        modelData.vendor_code || '',
      ],
      [
        'Contact Person',
        contactPersonName || '',
        'Receipt No',
        modelData.receipt_no || modelData.issue_no || '',
      ],
      [
        'Posting Date',
        modelData.posting_date || '',
        'Price List',
        modelData.price_list || '',
      ],
      [
        'Document Date',
        modelData.document_date || '',
        'Ref 1',
        modelData.ref1 || '',
      ],
      ['Ref 2', modelData.ref2 || '', 'Project', modelData.project_name || ''],
      ['Receipt Type', modelData.receipt_type || modelData.issue_type || ''],
    ];

    headerData.forEach((rowData) => {
      const r = worksheet.addRow(rowData);
      r.eachCell((cell, colIndex) => {
        cell.style = { ...cellStyle };
        if (colIndex === 1 || colIndex === 3) cell.font = { bold: true };
      });
    });

    worksheet.addRow([]);

    // ---------- 3. Items Section ----------
    const itemsTitleRow = worksheet.addRow(['Received Items Detail']);
    worksheet.mergeCells(`A${itemsTitleRow.number}:N${itemsTitleRow.number}`);
    itemsTitleRow.getCell(1).style = sectionTitleStyle;

    // Headers based on material receipt
    const itemsHeader = [
      'No',
      'Item No',
      'Item Name',
      'Quantity',
      'UOM',
      'Unit Price',
      'Total',
      'Warehouse',
      'Account Code',
      'Item Cost',
      'Total Stock',
      'Cost Center',
      'Project',
      'Remarks',
    ];

    const headerRow = worksheet.addRow(itemsHeader);
    headerRow.eachCell((cell) => (cell.style = headerStyle));

    // ---------- Items Data ----------
    (modelData.items || []).forEach((item: any, index: number) => {
      const row = worksheet.addRow([
        index + 1,
        item.item_no || '',
        item.item_name || '',
        parseFloat(item.quantity) || 0,
        getUOMName(item.uom_code) || '',
        parseFloat(item.unit_price) || 0,
        parseFloat(item.total) || 0,
        item.warehouse
          ? `${item.warehouse.warehouse_code} - ${item.warehouse.warehouse_name}`
          : '',
        item.accounts ? item.accounts.account_no : '',
        parseFloat(item.item_cost) || 0,
        parseFloat(item.total_stock) || 0,
        item.cost_center_name || item.cost_center || '',
        item.project_name || item.project || item.projcet_name || '',
        item.remarks || '',
      ]);

      row.eachCell((cell) => (cell.style = cellStyle));
    });

    worksheet.addRow([]);

    // ---------- 5. Remarks Section ----------
    const remarksTitleRow = worksheet.addRow(['Remarks']);
    worksheet.mergeCells(
      `A${remarksTitleRow.number}:N${remarksTitleRow.number}`,
    );
    remarksTitleRow.getCell(1).style = sectionTitleStyle;

    if (modelData.remarks) {
      const remarksRow = worksheet.addRow([modelData.remarks]);
      worksheet.mergeCells(`A${remarksRow.number}:N${remarksRow.number}`);
      remarksRow.getCell(1).style = cellStyle;
    }

    worksheet.addRow([]);

    // ---------- 6. Journal Remark ----------
    const journalTitleRow = worksheet.addRow(['Journal Remark']);
    worksheet.mergeCells(
      `A${journalTitleRow.number}:N${journalTitleRow.number}`,
    );
    journalTitleRow.getCell(1).style = sectionTitleStyle;

    if (modelData.journal_remark) {
      const journalRow = worksheet.addRow([modelData.journal_remark]);
      worksheet.mergeCells(`A${journalRow.number}:N${journalRow.number}`);
      journalRow.getCell(1).style = cellStyle;
    }

    worksheet.addRow([]);

    // ---------- Column Widths ----------
    worksheet.columns = [
      { width: 6 }, // No
      { width: 15 }, // Item No
      { width: 25 }, // Item Name
      { width: 10 }, // Quantity
      { width: 8 }, // UOM
      { width: 12 }, // Unit Price
      { width: 12 }, // Total
      { width: 20 }, // Warehouse
      { width: 15 }, // Account Code
      { width: 12 }, // Item Cost
      { width: 12 }, // Total Stock
      { width: 15 }, // Cost Center
      { width: 15 }, // Project
      { width: 20 }, // Remarks
    ];

    // ---------- Export Excel ----------
    const buffer = await workbook.xlsx.writeBuffer();
    const fileName = `${page}_${modelData.receipt_no || modelData.issue_no || new Date().getTime()}.xlsx`;
    FileSaver.saveAs(new Blob([buffer]), fileName);
  }

  ///////////// MATERIAL TRANSFER //////////////////
  async excelRecordMaterialTransfer(context: any, page: string): Promise<void> {
    const { model: modelData, uomList, contactPersons } = context;

    // Get contact person name
    let contactPersonName = '';
    if (modelData.contact_person_id && contactPersons?.length > 0) {
      const person = contactPersons.find(
        (p) => p.id == modelData.contact_person_id,
      );
      contactPersonName = person ? person.first_name : '';
    }

    if (!contactPersonName && modelData.vendor_name) {
      contactPersonName = modelData.vendor_name;
    }

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Material Transfer');

    // ---------- Styles ----------
    const titleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 16 },
      alignment: { horizontal: 'center' },
    };

    const sectionTitleStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, size: 12, color: { argb: 'FFFFFFFF' } },
      fill: {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF4472C4' },
      },
      alignment: { horizontal: 'left' },
    };

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true },
      fill: {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD9D9D9' },
      },
      border: {
        top: { style: 'thin' },
        bottom: { style: 'thin' },
        left: { style: 'thin' },
        right: { style: 'thin' },
      },
    };

    const cellStyle: Partial<ExcelJS.Style> = {
      border: {
        top: { style: 'thin' },
        bottom: { style: 'thin' },
        left: { style: 'thin' },
        right: { style: 'thin' },
      },
    };

    // ---------- 1. Main Title ----------
    const titleRow = worksheet.addRow(['MATERIAL TRANSFER']);
    titleRow.height = 25;
    worksheet.mergeCells('A1:L1');
    titleRow.getCell(1).style = titleStyle;

    worksheet.addRow([]);

    // ---------- 2. Header Information ----------
    const headerTitleRow = worksheet.addRow(['Header Information']);
    worksheet.mergeCells(`A3:L3`);
    headerTitleRow.getCell(1).style = sectionTitleStyle;

    // Helper function to get warehouse display name
    const getWarehouseName = (warehouse: any): string => {
      if (!warehouse) return '';
      if (warehouse.name) return warehouse.name;
      if (warehouse.warehouse_code && warehouse.warehouse_name) {
        return `${warehouse.warehouse_code} - ${warehouse.warehouse_name}`;
      }
      return warehouse.warehouse_name || '';
    };

    const headerData = [
      [
        'Business Partner',
        modelData.business_partner_name || '',
        'Transfer No',
        modelData.transfer_no || '',
      ],
      ['Name', modelData.name || '', 'Status', modelData.status || ''],
      [
        'Contact Person',
        modelData.contactPersonName || '',
        'Request Date',
        modelData.request_date || '',
      ],
      [
        'Ship To',
        modelData.ship_to || '',
        'Document Date',
        modelData.document_date || '',
      ],
      [
        'Price List',
        modelData.price_list_name || '',
        'From Warehouse',
        getWarehouseName(modelData.from_warehouse) || '',
      ],
      [
        'Project',
        modelData.project_name || '',
        'To Warehouse',
        getWarehouseName(modelData.to_warehouse) || '',
      ],
    ];

    headerData.forEach((rowData) => {
      const r = worksheet.addRow(rowData);
      r.eachCell((cell, colIndex) => {
        cell.style = { ...cellStyle };
        if (colIndex === 1 || colIndex === 3) cell.font = { bold: true };
      });
    });

    worksheet.addRow([]);

    // ---------- 3. Items Section ----------
    const itemsTitleRow = worksheet.addRow(['Transfer Items Detail']);
    worksheet.mergeCells(`A${itemsTitleRow.number}:O${itemsTitleRow.number}`);
    itemsTitleRow.getCell(1).style = sectionTitleStyle;

    // Headers for material transfer
    const itemsHeader = [
      'No',
      'Item No',
      'Item Name',
      'Quantity',
      'UOM',
      'From Warehouse',
      'To Warehouse',
      'Unit Price',
      'Total',
      'Account Code',
      'Item Cost',
      'Total Stock',
      'Cost Center',
      'Project',
      'Remarks',
    ];

    const headerRow = worksheet.addRow(itemsHeader);
    headerRow.eachCell((cell) => (cell.style = headerStyle));

    // Helper function to get UOM name
    const getUOMName = (uom_code: any): string => {
      if (uom_code && uomList) {
        const uom = uomList.find((u) => u.id == uom_code);
        return uom ? uom.name : '';
      }
      return '';
    };

    // ---------- Items Data ----------
    (modelData.items || []).forEach((item: any, index: number) => {
      const row = worksheet.addRow([
        index + 1,
        item.item_no || '',
        item.item_name || '',
        parseFloat(item.quantity) || 0,
        getUOMName(item.uom_code) || '',
        getWarehouseName(item.from_warehouse) || '', // From Warehouse
        getWarehouseName(item.to_warehouse) || '', // To Warehouse
        parseFloat(item.unit_price) || 0,
        parseFloat(item.total) || 0,
        item.accounts ? item.accounts.account_no : '',
        parseFloat(item.item_cost) || 0,
        parseFloat(item.total_stock) || 0,
        item.cost_center_name || item.cost_center || '',
        item.project_name || item.project || item.projcet_name || '',
        item.remarks || '',
      ]);

      row.eachCell((cell) => (cell.style = cellStyle));
    });

    worksheet.addRow([]);

    // ---------- 4. Remarks Section ----------
    if (modelData.remarks) {
      const remarksTitleRow = worksheet.addRow(['Remarks']);
      worksheet.mergeCells(
        `A${remarksTitleRow.number}:O${remarksTitleRow.number}`,
      );
      remarksTitleRow.getCell(1).style = sectionTitleStyle;

      const remarksRow = worksheet.addRow([modelData.remarks]);
      worksheet.mergeCells(`A${remarksRow.number}:O${remarksRow.number}`);
      remarksRow.getCell(1).style = cellStyle;
      worksheet.addRow([]);
    }

    // ---------- 5. Journal Remark ----------
    if (modelData.journal_remark) {
      const journalTitleRow = worksheet.addRow(['Journal Remark']);
      worksheet.mergeCells(
        `A${journalTitleRow.number}:O${journalTitleRow.number}`,
      );
      journalTitleRow.getCell(1).style = sectionTitleStyle;

      const journalRow = worksheet.addRow([modelData.journal_remark]);
      worksheet.mergeCells(`A${journalRow.number}:O${journalRow.number}`);
      journalRow.getCell(1).style = cellStyle;
    }

    worksheet.addRow([]);

    // ---------- Column Widths ----------
    worksheet.columns = [
      { width: 6 }, // No
      { width: 15 }, // Item No
      { width: 25 }, // Item Name
      { width: 10 }, // Quantity
      { width: 8 }, // UOM
      { width: 20 }, // From Warehouse
      { width: 20 }, // To Warehouse
      { width: 12 }, // Unit Price
      { width: 12 }, // Total
      { width: 15 }, // Account Code
      { width: 12 }, // Item Cost
      { width: 12 }, // Total Stock
      { width: 15 }, // Cost Center
      { width: 15 }, // Project
      { width: 20 }, // Remarks
    ];

    // ---------- Export Excel ----------
    const buffer = await workbook.xlsx.writeBuffer();
    const fileName = `${page}_${modelData.transfer_no || modelData.issue_no || new Date().getTime()}.xlsx`;
    FileSaver.saveAs(new Blob([buffer]), fileName);
  }

  ///Export Excel///
  exportToExcel(
    dataList: any[],
    reportName: string,
    tableHeaders: any[],
    reportType?: 'date' | 'year',
    startDate?: string,
    endDate?: string,
    year?: string,
  ): void {
    // Filter the dataList to include only the selected keys in tableHeaders
    const filteredData = dataList.map((item) => {
      const row: any = {};
      tableHeaders.forEach((header) => {
        const keys = header.key.split('.'); // Handle nested keys
        const value = keys.reduce((acc, key) => acc && acc[key], item);

        // Convert text to number if the format is numeric
        if (
          header.format === 'numberFormat' ||
          header.format === 'numberFormat1'
        ) {
          row[header.display] = value
            ? parseFloat(value.toString().replace(/,/g, ''))
            : 0; // Remove commas and convert to number
        } else if (header.format === 'dateFormat' && value) {
          row[header.display] = this.formatDateForExcel(value);
        } else {
          row[header.display] = value !== null && value !== undefined ? value : ''; // Keep as-is for non-numeric columns
        }
      });
      return row;
    });

    // Dynamically identify numeric columns and calculate totals
    const numericTotals: Record<string, number> = {};

    // Initialize totals for numeric columns
    tableHeaders.forEach((header) => {
      numericTotals[header.display] = 0; // Start totals at 0 for all columns
    });

    // Sum up values for numeric columns
    filteredData.forEach((row) => {
      tableHeaders.forEach((header) => {
        if (
          header.format === 'numberFormat' ||
          header.format === 'numberFormat1'
        ) {
          const value = row[header.display];
          if (!isNaN(value) && value !== null && value !== undefined) {
            numericTotals[header.display] += parseFloat(value);
          }
        }
      });
    });

    // Create a new workbook and worksheet
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Report');

    // Add company name, report title, and appropriate date/year row
    // worksheet.addRow([this.company_name]); // Static company name
    this.ensureCompanyName();
    worksheet.addRow([this.company_name]);
    worksheet.addRow([reportName]); // Dynamic report name

    // Add date range or year based on reportType
    if (reportType === 'date' && startDate && endDate) {
      worksheet.addRow([
        `Date Range: ${this.formatDate(startDate)} - ${this.formatDate(endDate)}`,
      ]);
    } else if (reportType === 'year') {
      if (year) {
        worksheet.addRow([`Year: ${year}`]);
      } else {
        worksheet.addRow(['']); // Add an empty row if no year is provided
      }
    } else {
      // Add an empty row for other cases
      worksheet.addRow(['']);
    }
    // worksheet.addRow([]); // Add a blank row for spacing

    const lastColLetter = this.getExcelColumnLetter(tableHeaders.length);

    // Style the company name row (A1)
    const companyNameCell = worksheet.getCell('A1');
    companyNameCell.font = { bold: true, size: 14, name: 'Times New Roman' };
    companyNameCell.alignment = { horizontal: 'center', vertical: 'middle' };

    // Merge cells for the company name
    worksheet.mergeCells(`A1:${lastColLetter}1`);

    // Style the report title row (A2)
    const reportTitleCell = worksheet.getCell('A2');
    reportTitleCell.font = { bold: true, size: 14, name: 'Times New Roman' };
    reportTitleCell.alignment = { horizontal: 'center', vertical: 'middle' };

    // Merge cells for the report title
    worksheet.mergeCells(`A2:${lastColLetter}2`);

    // Style the date/year row (A3)
    const dateYearCell = worksheet.getCell('A3');
    dateYearCell.font = { bold: true, size: 12, name: 'Times New Roman' };
    dateYearCell.alignment = { horizontal: 'center', vertical: 'middle' };

    // Merge cells for the date/year row
    worksheet.mergeCells(`A3:${lastColLetter}3`);

    // Add table headers
    const headerRow = worksheet.addRow(
      tableHeaders.map((header) => header.display),
    );

    // Style the header row
    headerRow.eachCell((cell) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFA7E3EB' }, // Light blue background color
      };
      cell.font = {
        name: 'Times New Roman',
        bold: true, // Bold text
        size: 12, // Font size
        color: { argb: 'FF000000' }, // Black text color
      };
      cell.alignment = {
        horizontal: 'center', // Center alignment
        vertical: 'middle', // Middle alignment
      };
    });

    // Add the filtered data rows
    filteredData.forEach((dataRow) => {
      const row = worksheet.addRow(Object.values(dataRow));

      // Style each cell in the row
      row.eachCell((cell) => {
        cell.font = {
          name: 'Times New Roman', // Font family

          size: 11, // Font size
          color: { argb: 'FF000000' }, // Black text color
        };
      });
    });

    // Set column widths
    tableHeaders.forEach((header, index) => {
      const columnIndex = index + 1; // Columns in Excel start at 1
      worksheet.getColumn(columnIndex).width =
        Math.max(
          header.display.length, // Based on header name length
          ...filteredData.map((dataRow) =>
            dataRow[header.display]
              ? dataRow[header.display].toString().length
              : 0,
          ), // Based on cell content
        ) + 2; // Add padding
    });

    // Add totals row
    const totalsRow = worksheet.addRow([]);
    totalsRow.getCell('A').value = 'Grand Total'; // Label for the totals row
    totalsRow.getCell('A').font = {
      bold: true,
      name: 'Times New Roman',
      size: 12,
    }; // Style the label

    // Add numeric totals to their respective columns and set background color for non-numeric fields
    tableHeaders.forEach((header, index) => {
      const columnIndex = index + 1; // Column indices in Excel start from 1
      if (
        header.format === 'numberFormat' ||
        header.format === 'numberFormat1'
      ) {
        totalsRow.getCell(columnIndex).value = numericTotals[header.display];
        totalsRow.getCell(columnIndex).font = { bold: true }; // Style the total value

        totalsRow.getCell(columnIndex).fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFA7E3EB' }, // Light blue background color
        };
      } else {
        // Set only background color for non-numeric fields
        totalsRow.getCell(columnIndex).fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFA7E3EB' }, // Light blue background color
        };
      }
    });

    // Style the grand total row
    totalsRow.eachCell((cell) => {
      cell.font = {
        name: 'Times New Roman',
        bold: true, // Bold text
        size: 12, // Font size
        color: { argb: 'FF000000' }, // Black text color
      };

      // cell.alignment = {
      //     horizontal: 'center',
      //     vertical: 'middle'
      // };
    });

    // Save the Excel file
    workbook.xlsx.writeBuffer().then((buffer) => {
      FileSaver.saveAs(
        new Blob([buffer]),
        `${reportName.replace(/\s+/g, '_')}.xlsx`,
      );
    });
  }

  getExcelColumnLetter(colIndex: number): string {
    let letter = '';
    while (colIndex > 0) {
      const temp = (colIndex - 1) % 26;
      letter = String.fromCharCode(temp + 65) + letter;
      colIndex = Math.floor((colIndex - temp - 1) / 26);
    }
    return letter || 'A';
  }

  private formatDateForExcel(dateStr: any): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  exportToExcelDetailed(
    dataList: any[],
    reportName: string,
    tableHeaders: any[],
    reportType?: 'date' | 'year',
    startDate?: string,
    endDate?: string,
    year?: string,
  ): void {
    // Filter the dataList to include only the selected keys in tableHeaders
    const filteredData = dataList.map((item, index) => {
      const row: any = {};
      row['S.NO'] = index + 1; // ✅ Use display name as key, not 'sno'
      tableHeaders.forEach((header) => {
        if (header.key === 'sno') return; // Skip as we already added
        const keys = header.key.split('.');
        let value = keys.reduce(
          (acc: any, key: string) => acc && acc[key],
          item,
        );

        // ✅ Fix: Only format if it's a valid non-formatted date string
        if (header.format === 'date' && value) {
          const formatted = this.formatDateForExcel(value);
          value =
            formatted !== 'NaN/NaN/NaN' && formatted !== 'Invalid Date'
              ? formatted
              : value;
        }

        row[header.display] = value ?? '';
      });
      return row;
    });

    // Initialize totals for numeric columns
    const numericTotals: Record<string, number> = {};
    tableHeaders.forEach((header) => {
      if (header.format === 'number') {
        numericTotals[header.display] = 0;
      }
    });

    // Sum up values for numeric columns
    filteredData.forEach((row) => {
      tableHeaders.forEach((header) => {
        if (header.format === 'number') {
          const value = row[header.display];
          if (
            value !== null &&
            value !== undefined &&
            value !== '' &&
            !isNaN(parseFloat(value))
          ) {
            numericTotals[header.display] += parseFloat(value);
          }
        }
      });
    });

    // Create a new workbook and worksheet
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Sales Enquiry Report');

    // Add company name
    this.ensureCompanyName();   
    // worksheet.addRow([this.company_name]);
    this.ensureCompanyName();
    worksheet.addRow([this.company_name]);
    // Add report title
    worksheet.addRow([reportName.replace(/_/g, ' ')]);
    // Add date range
    if (reportType === 'date' && startDate && endDate) {
      worksheet.addRow([
        `Date Range: ${this.formatDateForExcel(startDate)} - ${this.formatDateForExcel(endDate)}`,
      ]);
    } else if (reportType === 'year' && year) {
      worksheet.addRow([`Year: ${year}`]);
    } else {
      worksheet.addRow(['']);
    }
    worksheet.addRow([]); // Add blank row for spacing

    // Style the header rows
    const headerRows = [1, 2, 3];
    headerRows.forEach((rowNum) => {
      const row = worksheet.getRow(rowNum);
      row.eachCell((cell) => {
        cell.font = { bold: true, size: 12, name: 'Times New Roman' };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      });
      worksheet.mergeCells(
        `A${rowNum}:${String.fromCharCode(65 + tableHeaders.length)}${rowNum}`,
      );
    });

    // ✅ Fix: Build header display list with S.NO first, then rest
    const headerDisplayList = tableHeaders.map((header) => header.display);

    // Add table headers
    const headerRow = worksheet.addRow(headerDisplayList);
    headerRow.eachCell((cell) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFA7E3EB' },
      };
      cell.font = {
        name: 'Times New Roman',
        bold: true,
        size: 11,
        color: { argb: 'FF000000' },
      };
      cell.alignment = {
        horizontal: 'center',
        vertical: 'middle',
        wrapText: true,
      };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' },
      };
    });

    // ✅ Fix: Use headerDisplayList order to ensure columns align with headers
    filteredData.forEach((dataRow) => {
      const orderedValues = headerDisplayList.map(
        (display) => dataRow[display] ?? '',
      );
      const row = worksheet.addRow(orderedValues);
      row.eachCell((cell, colNumber) => {
        cell.font = {
          name: 'Times New Roman',
          size: 10,
          color: { argb: 'FF000000' },
        };
        cell.alignment = {
          horizontal: colNumber === 1 ? 'center' : 'left',
          vertical: 'middle',
        };
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        };
      });
    });

    // Add totals row
    const totalsRow = worksheet.addRow([]);
    totalsRow.getCell(1).value = 'GRAND TOTAL';
    totalsRow.getCell(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFA7E3EB' },
    };

    // ✅ Fix: Start colIndex at 2 (col 1 = GRAND TOTAL label, col 2 onwards = data)
    let colIndex = 2;
    tableHeaders.forEach((header) => {
      if (header.key === 'sno') {
        colIndex++;
        return;
      }
      if (header.format === 'number') {
        totalsRow.getCell(colIndex).value = numericTotals[header.display] || 0;
        totalsRow.getCell(colIndex).alignment = { horizontal: 'right' };
      }
      totalsRow.getCell(colIndex).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFA7E3EB' },
      };
      colIndex++;
    });

    // Style the grand total row
    totalsRow.eachCell((cell) => {
      cell.font = {
        name: 'Times New Roman',
        bold: true,
        size: 11,
        color: { argb: 'FF000000' },
      };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' },
      };
    });

    // Set column widths based on header display list
    headerDisplayList.forEach((display, index) => {
      const columnIndex = index + 1;
      let maxWidth = display.length;
      filteredData.forEach((dataRow) => {
        const cellValue = dataRow[display];
        if (cellValue) {
          maxWidth = Math.max(maxWidth, cellValue.toString().length);
        }
      });
      worksheet.getColumn(columnIndex).width = Math.min(
        Math.max(maxWidth + 2, 10),
        30,
      );
    });

    // Freeze the header row
    worksheet.views = [{ state: 'frozen', ySplit: 5 }];

    // Save the Excel file
    workbook.xlsx.writeBuffer().then((buffer) => {
      const fileName = `${reportName}_${this.formatDateForExcel(this.model.startDate)}_to_${this.formatDateForExcel(this.model.endDate)}.xlsx`;
      FileSaver.saveAs(new Blob([buffer]), fileName);
    });
  }

  // Helper function to format dates
  private formatDate(date: string): string {
    const d = new Date(date);
    return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
  }

  downloadPdf(model: any, pageUrl: string) {
    let document_id = model.id || '';
    let url_str = '';
    let docTypeTitle = 'Document';
    let defaultDocNo = '';

    if (pageUrl == 'purchase_indent') {
      docTypeTitle = 'Purchase_Indent';
      defaultDocNo = model?.indent_no;
      url_str = 'common/generatePurchaseIndentPDF';
    } else if (pageUrl == 'purchase_enquiry') {
      docTypeTitle = 'Purchase_Enquiry';
      defaultDocNo = model?.enquiry_no;
      url_str = 'common/generatePurchaseEnquiryPDF';
    } else if (pageUrl == 'purchase_compare_quotation') {
      docTypeTitle = 'Purchase_Compare_Quotation';
      defaultDocNo = model?.comparequote_no;
      url_str = 'common/generatePurchaseCompareQuotationPDF';
    } else if (pageUrl == 'purchase_orders') {
      docTypeTitle = 'Purchase_Order';
      defaultDocNo = model?.order_no;
      url_str = 'common/generatePurchaseOrderPDF';
    } else if (pageUrl == 'purchase_receipt') {
      docTypeTitle = 'Purchase_Receipt';
      defaultDocNo = model?.receipt_no;
      url_str = 'common/generatePurchaseReceiptPDF';
    } else if (pageUrl == 'purchase_invoice') {
      docTypeTitle = 'Purchase_Invoice';
      defaultDocNo = model?.invoice_no;
      url_str = 'common/generatePurchaseInvoicePDF';
    } else if (pageUrl == 'purchase_return') {
      docTypeTitle = 'Purchase_Return';
      defaultDocNo = model?.return_no;
      url_str = 'common/generatePurchaseReturnPDF';
    } else if (pageUrl == 'purchase_advancepayment') {
      docTypeTitle = 'Purchase_Advance_Payment';
      defaultDocNo = model?.return_no || model?.invoice_no;
      url_str = 'common/generatePurchaseAdvancePaymentPDF';
    } else if (pageUrl == 'purchase_quote') {
      docTypeTitle = 'Purchase_Quotation';
      defaultDocNo = model?.return_no || model?.quotation_no;
      url_str = 'common/generatePurchasequotePDF';
    } else if (pageUrl == 'purchase_creditmemo') {
      docTypeTitle = 'Purchase_Credit_Memo';
      defaultDocNo = model?.return_no || model?.credit_no;
      url_str = 'common/generatePurchasecreditmemoPDF';
    } else if (pageUrl == 'purchase_advance') {
      docTypeTitle = 'Purchase_Advance';
      defaultDocNo = model?.invoice_no;
      url_str = 'common/generatePurchaseAdvancePDF';
    } else if (pageUrl == 'sales_enquiry') {
      docTypeTitle = 'Sales_Enquiry';
      defaultDocNo = model?.enquiry_no;
      url_str = 'common/generateSalesEnquiryPDF';
    } else if (pageUrl == 'sales_quotation') {
      docTypeTitle = 'Sales_Quotation';
      defaultDocNo = model?.quotation_no;
      url_str = 'common/generateSalesQuotationPDF';
    } else if (pageUrl == 'sales_order') {
      docTypeTitle = 'Sales_Order';
      defaultDocNo = model?.order_no;
      url_str = 'common/generateSalesOrderPDF';
    } else if (pageUrl == 'sales_delivery') {
      docTypeTitle = 'Sales_Delivery';
      defaultDocNo = model?.delivery_no;
      url_str = 'common/generateSalesDeliveryPDF';
    } else if (pageUrl == 'sales_return') {
      docTypeTitle = 'Sales_Return';
      defaultDocNo = model?.return_no;
      url_str = 'common/generateSalesReturnPDF';
    } else if (pageUrl == 'sales_invoice') {
      docTypeTitle = 'Sales_Invoice';
      defaultDocNo = model?.invoice_no;
      url_str = 'common/generateSalesInvoicePDF';
    } else if (pageUrl == 'sales_advance') {
      docTypeTitle = 'Sales_Advance';
      defaultDocNo = model?.invoice_no;
      url_str = 'common/generateSalesAdvancePDF';
    } else if (pageUrl == 'service_invoice') {
      docTypeTitle = 'Service_Invoice';
      defaultDocNo = model?.service_invoice_no;
      url_str = 'common/generateServiceInvoicePDF';
    } else if (pageUrl == 'spare_invoice') {
      docTypeTitle = 'Spare_Invoice';
      defaultDocNo = model?.invoice_no;
      url_str = 'common/generateSpareInvoicePDF';
    } else if (pageUrl == 'outgoing_payment' || pageUrl == 'outgoing_payments') {
      docTypeTitle = 'Outgoing_Payment';
      defaultDocNo = model?.outgoing_no;
      url_str = 'common/generateOutgoingPaymentPDF';
    } else if (pageUrl == 'incoming_payment' || pageUrl == 'incoming_payments') {
      docTypeTitle = 'Incoming_Payment';
      defaultDocNo = model?.outgoing_no || model?.incoming_no;
      url_str = 'common/generateIncomingPaymentPDF';
    } else if (pageUrl == 'sales_credit') {
      docTypeTitle = 'Sales_Credit_Memo';
      defaultDocNo = model?.credit_no;
      url_str = 'common/generateSalesCreditMemoPDF';
    } else if (pageUrl == 'sales_advancepayment') {
      docTypeTitle = 'Sales_Advance_Payment';
      defaultDocNo = model?.return_no || model?.invoice_no;
      url_str = 'common/generateSalesAdvancePaymentPDF';
    } else if (pageUrl == 'job_casting') {
      docTypeTitle = 'Job_Costing';
      defaultDocNo = model?.jobcost_no;
      url_str = 'common/generateJobCastingPDF';
    } else if (pageUrl == 'jobtransmittal') {
      docTypeTitle = 'Job_Transmittal';
      defaultDocNo = model?.jts_no;
      url_str = 'common/generateJobTransmittalPDF';
    } else if (pageUrl == 'material_issue') {
      docTypeTitle = 'Material_Issue';
      defaultDocNo = model?.issue_no;
      url_str = 'common/generateMaterialIssuePdf';
    } else if (pageUrl == 'material_receipt') {
      docTypeTitle = 'Material_Receipt';
      defaultDocNo = model?.receipt_no;
      url_str = 'common/generateMaterialReceiptPdf';
    } else if (pageUrl == 'material_transfer') {
      docTypeTitle = 'Material_Transfer';
      defaultDocNo = model?.transfer_no;
      url_str = 'common/generateMaterialTransferPdf';
    } else {
      docTypeTitle = pageUrl || 'Document';
    }

    const filename = this.buildExportFileName(model, docTypeTitle, defaultDocNo);

    if (url_str) {
      this.apiService
        .post(url_str, { document_id: document_id }, { responseType: 'blob' })
        .subscribe((response) => {
          const blob = new Blob([response], { type: 'application/pdf' });
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = filename + '.pdf';
          link.click();
          window.URL.revokeObjectURL(url);
        });
    }
  }

  private buildExportFileName(model: any, docType: string, defaultDocNo?: string): string {
    const custName = (model?.name || model?.customer_name || model?.vendor_name || model?.card_name || model?.bp_name || '').toString().trim();
    const rawDocNo = defaultDocNo || model?.invoice_no || model?.order_no || model?.delivery_no || model?.quotation_no || model?.enquiry_no || model?.indent_no || model?.receipt_no || model?.return_no || model?.credit_no || model?.comparequote_no || model?.landedcost_no || model?.doc_no || '';

    const cleanCust = custName.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_\-]/g, '');
    const cleanType = docType.trim().replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_\-]/g, '');
    const cleanDocNo = rawDocNo.toString().trim().replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_\-]/g, '');

    const parts = [];
    if (cleanCust) parts.push(cleanCust);
    if (cleanType) parts.push(cleanType);
    if (cleanDocNo) parts.push(cleanDocNo);

    if (parts.length === 0) {
      const today = new Date().toISOString().slice(0, 10);
      return `Document_${today}`;
    }

    return parts.join('_');
  }

    async viewReport(model: any, pageUrl: string) {
  let document_id = model.id || '';
  if (document_id != '') {
    let component;
    let title;
    if (pageUrl == "/reports/tax-invoice") {
      title = "Tax Invoice";
      component = (await import('../reports/tax-invoice/tax-invoice.component')).TaxInvoiceComponent;
    }
    if (pageUrl == "/reports/purchase-invoice") {
      title = "Purchase Invoice";
      component = (await import('../reports/purchase-invoice-pdf/purchase-invoice-pdf.component')).PurchaseInvoicePdfComponent;
    }
    else if (pageUrl == '/reports/delivery-order') {
      title = "DELIVERY ORDER";
      component = (await import('../reports/delivery-order/delivery-order.component')).DeliveryOrderComponent;
    }
    else if (pageUrl == '/reports/purchase-order') {
      title = "PURCHASE ORDER";
      component = (await import('../reports/purchase-order/purchase-order.component')).PurchaseOrderComponent;
    }
    else if (pageUrl == '/maintenance/jobcard-sheet') {
      title = "Job card Sheet";
      component = (await import('../maintenance/jobacard-sheet/jobacard-sheet.component')).JobacardSheetComponent;
    }
    else if (pageUrl == '/maintenance/maintenancecarried-sheet') {
      title = "Maintenance Carried Sheet";
      component = (await import('../maintenance/maintenancecarried-sheet/maintenancecarried-sheet.component')).MaintenancecarriedSheetComponent;
    }
    const url = this.router.serializeUrl(this.router.createUrlTree([pageUrl, document_id]));
    this.tabService.changeMenuType(title, component, url, document_id)
    // window.open(url, '_blank');
  }
}

  // viewReport(model: any, pageUrl: string) {
  //   let document_id = model.id || '';
  //   if (document_id != '') {
  //     let component;
  //     let title;
  //     if (pageUrl == '/reports/tax-invoice') {
  //       title = 'Tax Invoice';
  //       component = TaxInvoiceComponent;
  //     }
  //     if (pageUrl == '/reports/purchase-invoice') {
  //       title = 'Purchase Invoice';
  //       component = PurchaseInvoicePdfComponent;
  //     } else if (pageUrl == '/reports/delivery-order') {
  //       title = 'DELIVERY ORDER';
  //       component = DeliveryOrderComponent;
  //     } else if (pageUrl == '/reports/purchase-order') {
  //       title = 'PURCHASE ORDER';
  //       component = PurchaseOrderComponent;
  //     } else if (pageUrl == '/maintenance/jobcard-sheet') {
  //       title = 'Job card Sheet';
  //       component = JobacardSheetComponent;
  //     } else if (pageUrl == '/maintenance/maintenancecarried-sheet') {
  //       title = 'Maintenance Carried Sheet';
  //       component = MaintenancecarriedSheetComponent;
  //     }
  //     const url = this.router.serializeUrl(
  //       this.router.createUrlTree([pageUrl, document_id]),
  //     );
  //     this.tabService.changeMenuType(title, component, url, document_id);
  //     // window.open(url, '_blank');
  //   }
  // }

  onEnterKeyPressed(event: Event, findNo: ElementRef, page: string) {
    const keyboardEvent = event as KeyboardEvent;
    const inputElement = event.target as HTMLInputElement;
    const document_no = inputElement.value.trim();
    if (keyboardEvent.key === 'Enter' && document_no != '') {
      this.onSearchDocumentNo(document_no, page);
    }

    keyboardEvent.preventDefault();
  }

  onSearchDocumentNo(document_no, pageUrl: string) {
    this.apiService
      .post(pageUrl + '/searchDocumentNo', { document_no: document_no })
      .subscribe((data) => {
        this.model = data.data;
        this.model.sub_total = this.formatNumber(this.model.sub_total || 0);
        this.model.discount_percent = this.formatNumber(
          this.model.discount_percent || 0,
        );
        this.model.gross_amount = this.formatNumber(
          this.model.gross_amount || 0,
        );
        this.model.discount = this.formatNumber(this.model.discount || 0);
        this.model.tax = this.formatNumber(this.model.tax || 0);
        this.model.freight = this.formatNumber(this.model.freight || 0);
        this.model.round_off = this.formatNumber(this.model.round_off || 0);
        this.model.total = this.formatNumber(this.model.total || 0);
        if (pageUrl == 'jobcard') {
        }
        // this.model.items.push( {
        //   id: '',
        //   item_id:'',
        //   item_no: '',
        //   quantity: '',
        //   unit_price: '',
        //   cog_distr_rule: '',
        //   discount: '',
        //   distr_rule: '',
        //   tax_code: '',
        //   total: '',
        //   uom_code: '',
        //   remarks: '',
        // },)

        this.modelSubject.next(this.model);
      });
  }

  formatNumber(value: number): string {
    return value.toFixed(3);
  }

  getButtonIconConfig(
    pageName: string,
  ): Array<{ name: string; action: string }> {
    switch (pageName) {
      case 'sales_enquiry':
        return [{ name: 'Print', action: 'printRecord' }];

      case 'sales_invoice':
        return [
          { name: 'Print', action: 'printRecord' },
          { name: 'Excel', action: 'excelRecord' },
        ];

      case 'purchase_invoice':
        return [
          { name: 'Print', action: 'printRecord' },
          { name: 'Excel', action: 'excelRecord' },
        ];

      // Add more cases as needed for different pages

      default:
        return [];
    }
  }

  //   private  configurations: { [key: string]: (printRecordFn: () => void, excelRecordFn: () => void, viewReportFn:()=>void,
  //     findRecordFn:()=>void, addNewRecordFn:()=>void, firstRecordFn:()=>void, previousRecordFn:()=>void, nextRecordFn:()=>void,
  //     lastRecordFn:()=>void,  duplicateRecordFn:()=>void,  backFn:()=>void) => any[] } = {

  //     purchase_invocie: (printRecordFn: () => void, excelRecordFn: () => void, viewReportFn:()=>void,
  //     findRecordFn:()=>void, addNewRecordFn:()=>void, firstRecordFn:()=>void, previousRecordFn:()=>void, nextRecordFn:()=>void,
  //     lastRecordFn:()=>void,  duplicateRecordFn:()=>void,  backFn:()=>void) => [

  //     {
  //       name: 'Print',
  //       onclickevent: () => printRecordFn()
  //     },
  //     {
  //       name: 'Excel',
  //       onclickevent: () => excelRecordFn()
  //     },
  //     {
  //       name: 'PDF',
  //       onclickevent: () => viewReportFn()
  //     },
  //     {
  //       name: 'Find',
  //       onclickevent: () => findRecordFn()
  //     },
  //     {
  //       name: 'Add New',
  //       onclickevent: () => addNewRecordFn()
  //     },
  //     {
  //       name: 'First Record',
  //       onclickevent: () => firstRecordFn()
  //     },
  //     {
  //       name: 'Previous Record',
  //       onclickevent: () => previousRecordFn()
  //     },
  //     {
  //       name: 'Next Record',
  //       onclickevent: () => nextRecordFn()
  //     },
  //     {
  //       name: 'Last Record',
  //       onclickevent: () => lastRecordFn()
  //     },
  //     {
  //       name: 'Duplicate',
  //       onclickevent: () => duplicateRecordFn()
  //     },
  //     {
  //       name: 'Back',
  //       onclickevent: () => backFn()
  //     }
  //   ],

  //   purchase_quotation: (printRecordFn: () => void, excelRecordFn: () => void, viewReportFn:()=>void,
  //   findRecordFn:()=>void, addNewRecordFn:()=>void, firstRecordFn:()=>void, previousRecordFn:()=>void, nextRecordFn:()=>void,
  //   lastRecordFn:()=>void,  duplicateRecordFn:()=>void,  backFn:()=>void) => [

  //   {
  //     name: 'Print',
  //     onclickevent: () => printRecordFn()
  //   },
  //   {
  //     name: 'Excel',
  //     onclickevent: () => excelRecordFn()
  //   },
  //   {
  //     name: 'PDF',
  //     onclickevent: () => viewReportFn()
  //   },
  //   {
  //     name: 'Find',
  //     onclickevent: () => findRecordFn()
  //   },
  //   {
  //     name: 'Add New',
  //     onclickevent: () => addNewRecordFn()
  //   },
  //   {
  //     name: 'First Record',
  //     onclickevent: () => firstRecordFn()
  //   },
  //   {
  //     name: 'Previous Record',
  //     onclickevent: () => previousRecordFn()
  //   },
  //   {
  //     name: 'Next Record',
  //     onclickevent: () => nextRecordFn()
  //   },
  //   {
  //     name: 'Last Record',
  //     onclickevent: () => lastRecordFn()
  //   },
  //   {
  //     name: 'Duplicate',
  //     onclickevent: () => duplicateRecordFn()
  //   },
  //   {
  //     name: 'Back',
  //     onclickevent: () => backFn()
  //   }
  // ],
  // purchase_comparequotation: (printRecordFn: () => void, excelRecordFn: () => void, viewReportFn:()=>void,
  // findRecordFn:()=>void, addNewRecordFn:()=>void, firstRecordFn:()=>void, previousRecordFn:()=>void, nextRecordFn:()=>void,
  // lastRecordFn:()=>void,  duplicateRecordFn:()=>void,  backFn:()=>void) => [

  // {
  //   name: 'Print',
  //   onclickevent: () => printRecordFn()
  // },
  // {
  //   name: 'Excel',
  //   onclickevent: () => excelRecordFn()
  // },
  // {
  //   name: 'PDF',
  //   onclickevent: () => viewReportFn()
  // },
  // {
  //   name: 'Find',
  //   onclickevent: () => findRecordFn()
  // },
  // {
  //   name: 'Add New',
  //   onclickevent: () => addNewRecordFn()
  // },
  // {
  //   name: 'First Record',
  //   onclickevent: () => firstRecordFn()
  // },
  // {
  //   name: 'Previous Record',
  //   onclickevent: () => previousRecordFn()
  // },
  // {
  //   name: 'Next Record',
  //   onclickevent: () => nextRecordFn()
  // },
  // {
  //   name: 'Last Record',
  //   onclickevent: () => lastRecordFn()
  // },
  // {
  //   name: 'Duplicate',
  //   onclickevent: () => duplicateRecordFn()
  // },
  // {
  //   name: 'Back',
  //   onclickevent: () => backFn()
  // }
  // ],
  // };

  //   // constructor() {}

  //   // // Define the actual methods that the buttons will call
  //   // printRecord() {
  //   //   console.log('Print Record');
  //   //   // Implement the logic for printRecord
  //   // }

  //   // excelRecord() {
  //   //   console.log('Excel Record');
  //   //   // Implement the logic for excelRecord
  //   // }

  //   // viewReport() {
  //   //   console.log('View Report');
  //   //   // Implement the logic for viewReport
  //   // }

  //   // findRecord() {
  //   //   console.log('Find Record');
  //   //   // Implement the logic for findRecord
  //   // }

  //   // addNewRecord() {
  //   //   console.log('Add New Record');
  //   //   // Implement the logic for addNewRecord
  //   // }

  //   // firstRecord() {
  //   //   console.log('First Record');
  //   //   // Implement the logic for firstRecord
  //   // }

  //   // previousRecord() {
  //   //   console.log('Previous Record');
  //   //   // Implement the logic for previousRecord
  //   // }

  //   // nextRecord() {
  //   //   console.log('Next Record');
  //   //   // Implement the logic for nextRecord
  //   // }

  //   // lastRecord() {
  //   //   console.log('Last Record');
  //   //   // Implement the logic for lastRecord
  //   // }

  //   // duplicateRecord() {
  //   //   console.log('Duplicate Record');
  //   //   // Implement the logic for duplicateRecord
  //   // }

  //   // back() {
  //   //   console.log('Back');
  //   //   // Implement the logic for back
  //   // }

  //   // Method to get the configuration
  //   getConfig(page: string,  printRecordFn: () => void, excelRecordFn: () => void, viewReportFn:()=>void,
  //   findRecordFn:()=>void, addNewRecordFn:()=>void, firstRecordFn:()=>void, previousRecordFn:()=>void, nextRecordFn:()=>void,
  //   lastRecordFn:()=>void,  duplicateRecordFn:()=>void,  backFn:()=>void): any[] {
  //     return this.configurations[page](printRecordFn, excelRecordFn, viewReportFn,
  //     findRecordFn, addNewRecordFn, firstRecordFn, previousRecordFn, nextRecordFn,
  //     lastRecordFn,  duplicateRecordFn,  backFn);
  //   }

  // EXCEL DOWNLOAD CHARTS OF ACC
  // async exportAccountsToExcel(accountsTree: any[], page: string): Promise<void> {
  //   try {
  //     const workbook = new ExcelJS.Workbook();
  //     const worksheet = workbook.addWorksheet('Chart of Accounts');

  //     // Define styles
  //     const headerStyle: Partial<ExcelJS.Style> = {
  //       font: { bold: true, size: 12 },
  //       fill: {
  //         type: 'pattern',
  //         pattern: 'solid',
  //         fgColor: { argb: 'FFE6E6E6' }
  //       },
  //       border: {
  //         top: { style: 'thin' },
  //         left: { style: 'thin' },
  //         bottom: { style: 'thin' },
  //         right: { style: 'thin' }
  //       }
  //     };

  //     const cellStyle: Partial<ExcelJS.Style> = {
  //       border: {
  //         top: { style: 'thin' },
  //         left: { style: 'thin' },
  //         bottom: { style: 'thin' },
  //         right: { style: 'thin' }
  //       }
  //     };

  //     // Add headers
  //     const headers = ['Level 1', 'Level 2', 'Level 3', 'Level 4', 'Level 5', 'Account No', 'Account Name'];
  //     const headerRow = worksheet.addRow(headers);
  //     headerRow.eachCell(cell => {
  //       cell.style = headerStyle;
  //     });

  //     // Process accounts tree and add rows
  //     this.addAccountsToWorksheet(worksheet, accountsTree, 0, cellStyle);

  //     // Set column widths
  //     worksheet.columns = [
  //       { width: 30 }, // Level 1
  //       { width: 30 }, // Level 2
  //       { width: 30 }, // Level 3
  //       { width: 30 }, // Level 4
  //       { width: 30 }, // Level 5
  //       { width: 15 }, // Account No
  //       { width: 40 }  // Account Name
  //     ];

  //     // Generate Excel file
  //     const buffer = await workbook.xlsx.writeBuffer();
  //     const data = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  //     FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
  //   } catch (error) {
  //     console.error('Error generating chart of accounts:', error);
  //     throw error;
  //   }
  // }

  // addAccountsToWorksheet(worksheet: ExcelJS.Worksheet, accounts: any[], level: number, cellStyle: Partial<ExcelJS.Style>) {
  //   accounts.forEach(account => {
  //     const rowData = ['', '', '', '', '', account.account_no, account.account_name];

  //     // Set the appropriate level column
  //     if (level < 5) {
  //       rowData[level] = account.account_name;
  //     }

  //     const row = worksheet.addRow(rowData);

  //     // Apply cell style
  //     row.eachCell(cell => {
  //       cell.style = cellStyle;
  //     });

  //     // Process children recursively
  //     if (account.children && account.children.length > 0) {
  //       this.addAccountsToWorksheet(worksheet, account.children, level + 1, cellStyle);
  //     }
  //   });
  // }

  async exportAccountsToExcel(
    accountsTree: any[],
    page: string,
  ): Promise<void> {
    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Chart of Accounts');

      const headerStyle: Partial<ExcelJS.Style> = {
        font: { bold: true, size: 12 },
        fill: {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFE6E6E6' },
        },
        border: {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        },
      };

      const cellStyle: Partial<ExcelJS.Style> = {
        border: {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        },
      };

      const currencyStyle: Partial<ExcelJS.Style> = {
        ...cellStyle,
        numFmt: '#,##0.00',
      };

      const headers = [
        'Level 1',
        'Level 2',
        'Level 3',
        'Level 4',
        'Level 5',
        'Account No',
        'Account Name',
        'Balance',
      ];
      const headerRow = worksheet.addRow(headers);
      headerRow.eachCell((cell) => {
        cell.style = headerStyle;
      });

      this.addAccountsToWorksheet(
        worksheet,
        accountsTree,
        0,
        cellStyle,
        currencyStyle,
      );

      worksheet.columns = [
        { width: 30 },
        { width: 30 },
        { width: 30 },
        { width: 30 },
        { width: 30 },
        { width: 15 },
        { width: 40 },
        { width: 15 },
      ];

      const buffer = await workbook.xlsx.writeBuffer();
      const data = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      FileSaver.saveAs(data, `${page}_${new Date().getTime()}.xlsx`);
    } catch (error) {
      console.error('Error generating chart of accounts:', error);
      throw error;
    }
  }

  addAccountsToWorksheet(
    worksheet: ExcelJS.Worksheet,
    accounts: any[],
    level: number,
    cellStyle: Partial<ExcelJS.Style>,
    currencyStyle: Partial<ExcelJS.Style>,
  ) {
    accounts.forEach((account) => {
      const rowData = [
        '',
        '',
        '',
        '',
        '',
        account.account_no,
        account.account_name,
        account.balance || 0,
      ];

      if (level < 5) {
        rowData[level] = account.account_name;
      }

      const row = worksheet.addRow(rowData);

      row.eachCell((cell, colNumber) => {
        if (colNumber === 8) {
          cell.style = currencyStyle;
        } else {
          cell.style = cellStyle;
        }
      });

      if (account.children && account.children.length > 0) {
        this.addAccountsToWorksheet(
          worksheet,
          account.children,
          level + 1,
          cellStyle,
          currencyStyle,
        );
      }
    });
  }
}
