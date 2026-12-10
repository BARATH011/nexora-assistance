import { Component, ElementRef, Input, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import * as numberToWords from 'number-to-words';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-purchase-invoice-pdf',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './purchase-invoice-pdf.component.html',
  styleUrl: './purchase-invoice-pdf.component.scss'
})
export class PurchaseInvoicePdfComponent {
 
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input() id: any;
  @ViewChild('content', { static: false }) content: ElementRef;
  reportData: any = {
    "id": '',
    "vendor_id": '',
    "location_id": '',
    "transaction_type": '',
    "invoice_no": '',
    "status": "",
    "invoice_date": "",
    "posting_date": null,
    "name": "",
    "contact_person_id": null,
    "vendor_ref_no": null,
    "payment_term_id": '',
    "bp_project_id": null,
    "sales_emp_id": '',
    "owner_id": '',
    "sub_total": '',
    "discount_percent": null,
    "discount": null,
    "tax": '',
    "round_off": '',
    "total": 0,
    "freight": null,
    "applied_amount": null,
    "paid_amount": null,
    "balance_amount": null,
    "remarks": "",
    "currency_id": '',

    "buyer": { "id": '', "first_name": "", "middle_name": null, "last_name": "", "name": "" },
    "owner": { "id": '', "first_name": "", "middle_name": null, "last_name": "", "name": "" },
    "vendor": { "id": '', "code": "", "code1": "", "name": "", "foreign_name": "", "group_id": '', "currency_id": '', "federal_tax_id": null, "telephone": null, "mobile": null, "fax": null, "email": null, "website": null, "password": null, "shippingtype_id": null, "industry_id": null, "businesspartner_type_id": null, "contact_person": null, "contactPersons": [] },
    "items": [{ "id": '', "invoice_id": '', "item_id": '', "item_no": "", "quantity": '', "unit_price": null, "cog_distr_rule": null, "discount": null, "distr_rule": null, "tax_code": "", "total": null, "uom_code": "", "cost_center_id": null, "remarks": "", "remaining_qty": null, "order_id": null, "tax_rate": '', "tax_amount": null, "warehouse_id": '', "order_status": null, "order_quantity": null, "item_name": "" },
    ],
    "attachments_list": [], "freight_charges": [],
    "company": { "company_name": "", "full_address": "" }

  };

  buttonConfig = {
    name: 'Download PDF',
    onclickevent: () => this.generatePDF()
  };
  current_date: any = new Date();

  constructor(private apiService: ApiService,
    private route: ActivatedRoute,
    private router: Router,
    private iconButtonService: IconButtonService,
      private tabService: TabService,
        private loadingService: LoadingService,
  ) { }

  ngOnInit(): void {
    
      this.getReportData(this.itemId)
      this.generatePDF();
  }


  getReportData(id: any): void {


    this.apiService.get('purchaseinvoice/' + id)
      .subscribe(
        data => {

          this.reportData = data.data;

        });

  }
   ngAfterViewInit(): void {
    setTimeout(() => {
       this.back();
      // this.generatePDF();
    }, 100);
  }

  back() {

    this.tabService.back('/purchase/invoice', this.tabId);
  }

  get emptyRows() {
    const minRows = 10;
    const itemsLength = this.reportData.items.length;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }

  public getHtmlContent(): string {
    const contentHtml = this.content.nativeElement.innerHTML;
    const styles = `
      <style>
      .invoice-container {
        font-family: Arial, sans-serif;
        width: 100%;
        margin: 0 auto;
        border: 1px solid #000;
        padding: 10px;
      }
      
      .header {
        
        text-align: center;
       
        display: flex;
        justify-content: space-between;
        border-bottom: 1px solid #000;
        padding-bottom: 10px;
        margin-bottom: 10px;
      }
      table th {
        
        text-align: left;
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
      
      .item-table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 10px;
      }
      
      .item-table th, .item-table td {
        border: 1px solid #000;
        padding: 8px;
        text-align: left;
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
      
      </style>
    `;
    return `
      <html>
        <head>${styles}</head>
        <body>${contentHtml}</body>
      </html>
    `;
    //return this.content.nativeElement.innerHTML;
  }

  public generatePDF(): void {
    //const htmlContent = this.getHtmlContent();

   // this.apiService.post('common/generatePDF', { html: htmlContent }, { responseType: 'blob' }).subscribe(response => {
    this.apiService.post('common/generatePurchaseInvoicePDF', { document_id: this.itemId }, { responseType: 'blob' }).subscribe(response => {
   
      const blob = new Blob([response], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      let icurrent_date = this.reportData.invoice_no + "-" + this.current_date.toISOString().slice(0, 10);
      //link.download = 'tax-invoice-' + icurrent_date + '.pdf';
       link.download =  this.reportData?.invoice_no + '.pdf';
      link.click();
      window.URL.revokeObjectURL(url);
    });
  }

  print(): void {
    // // const printContents = document.getElementById('poTable').outerHTML;
   // const printContents = this.content.nativeElement.innerHTML;
    // const originalContents = document.body.innerHTML;
    // document.body.innerHTML = printContents;
    // window.print();
    // document.body.innerHTML = originalContents;
    // window.location.reload();
    this.iconButtonService.printRecord(this.content, 'purchaseinvoice');
  }

  sumof(val1: any, val2: any) {
    val1 = (val1 == "" || val1 == null) ? 0 : val1;
    val2 = (val2 == "" || val2 == null) ? 0 : val2;
    return parseFloat(val1) + parseFloat(val2);
  }

  setAmountInWords(amount: number) {
    const words = numberToWords.toWords(amount); // Converts number to words
    return `${this.capitalizeFirstLetter(words)} Only`;
  }

  capitalizeFirstLetter(text: string) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }
}
