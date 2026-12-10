import { Component, ElementRef, Input, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import * as numberToWords from 'number-to-words';
import { TabService } from 'src/app/_services/tab.service';
import { DattaConfig } from 'src/app/app-config';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { LoadingService } from 'src/app/_services/loading.service';

@Component({
  selector: 'app-purchase-order-pdf',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './purchase-order-pdf.component.html',
  styleUrl: './purchase-order-pdf.component.scss'
})
export class PurchaseOrderPdfComponent {
  imageUrl: any = "../../assets/images/haima_header.png";
  reportData: any = {items:[],authorizer:[], vendor:{contactPersons:[]}};
  current_date = new Date();
  buttonConfig = {
    name: 'Download PDF',
    onclickevent: () => this.generatePDF()
  };
  fileUrl = DattaConfig.fileUrl;
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input() id: any;

  @ViewChild('content', { static: false }) content: ElementRef;
  loading = false;
  constructor(private apiService: ApiService,
    private route: ActivatedRoute,
    private router: Router,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private loadingService: LoadingService,
  ) { }



  ngOnInit(): void {


    this.getReportData(this.itemId)
    //this.generatePDF();
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.back();
      this.generatePDF();
    }, 100);
  }

  back() {

    this.tabService.back('purchase/orders', this.tabId);
  }


  sumof(val1: any, val2: any) {
    return parseFloat(val1) + parseFloat(val2);
  }

  setAmountInWords(amount: number) {
    const words = numberToWords.toWords(amount); // Converts number to words
    return `${this.capitalizeFirstLetter(words)} Only`;
  }

  capitalizeFirstLetter(text: string) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  getReportData(id: any): void {

    //this.apiService.get('purchaseinvoice/'+invoice_id)
    this.apiService.get('purchaseorder/' + id)
      .subscribe(
        data => {

          this.reportData = data.data;
          this.imageUrl = this.getFilePath(this.reportData?.company?.pdf_header_file);
        });

  }

  getFilePath(filename) {
    return this.fileUrl + "" + filename;
  }

  get emptyRows() {
    const minRows = 25;
    const itemsLength = this.reportData?.items?.length;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }

  sumofQuantity() {

    let sub_total = this.reportData?.items?.reduce((sum, item) => {
      const itemTotal = parseFloat(item.quantity) || 0;

      return sum + itemTotal;
    }, 0);
    return sub_total;
  }

  sumOfTaxableValue(): number {
    return this.reportData?.items?.reduce((sum, item) => {
      return sum + (parseFloat(item.total) || 0);
    }, 0);
  }

  sumOfTaxAmount(): number {
    return this.reportData?.items?.reduce((sum, item) => {
      return sum + (parseFloat(item.tax_amount) || 0);
    }, 0);
  }

  sumOfTotalAmount(): number {
    return this.sumOfTaxableValue() + this.sumOfTaxAmount();
  }

  sumOfTax() {
    //let total_qty = this.sumofQuantity()

    let total_qty = this.reportData?.items?.length

    let total_taxrate = this.reportData?.items?.reduce((sum, item) => {
      return sum + (parseFloat(item.tax_rate) || 0);
    }, 0);

    let tax_rate = total_taxrate / total_qty;
    return tax_rate
  }

  public getHtmlContent(): string {
    const contentHtml = this.content.nativeElement.innerHTML;
    const styles = `
        <style>
          .invoice-container {
    font-family: Arial, sans-serif, Helvetica, Calibri;
    font-size: 15px;
    width: 80%;
    margin: 0 auto;
    //border: 1px solid #000;
    padding: 10px;
}

.header {
     text-align: center;
    margin-bottom: 5px;
}
.header img {
    width: 100%;
    
}
.header-image{
    height:120px;
}
.text-left {
    text-align: left;
}

.text-right {
    text-align: right;
}

.text-center {
    text-align: center;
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
 /* Base Table Styles */
table {
    width: 100%;
    border-collapse: collapse;
}

/* General .table Styles */
.table, .item-table {
    width: 100%;
    border-collapse: collapse;
    _margin-bottom: 10px;
}

.table .inner-table td, .table .inner-table th{
    border: none;
}

/* Borders and Cell Padding */
.table td, 
.table th, 
.item-table td, 
.item-table th {
    padding: 2px;
    text-align: left;
    border: 1px solid #000;
}
 
/* Specific Styles for .table */
.table th {
    background-color: #f2f2f2;
    border: 1px solid #000!important;
}

.table-bottom-highlight th,
.table-bottom-highlight td {
    border-bottom: 2px solid rgb(146, 200, 240);
}

/* Specific Styles for .item-table */
.item-table tbody td {
    border-left: 1px solid #000; /* Left border */
    border-right: 1px solid #000; /* Right border */
}

/* Ensure the last row has a bottom border */
.item-table tbody tr:last-child td {
    border-bottom: 1px solid #000;
}

/* Footer Styling */
.table tfoot td {
    font-weight: bold;
}
.table-outer-border {
    border: 1px solid #000;
}

table td p{
    padding:0px!important;
   margin:0px;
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
    this.loadingService.show();
    
    this.apiService.put('common/generatePDF', { document_id: this.itemId }, { 
      responseType: 'blob',
      observe: 'response' // Important to get full response with headers
    }).subscribe({
      next: (response) => {
        //const filename =  'purchase_order.pdf';
        const blob = new Blob([response], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        //let filename = this.reportData?.order_no  + "_" + this.current_date.toISOString().slice(0, 10)+ '.pdf';
        let filename = this.reportData?.order_no + '.pdf';
        link.download = filename;
        link.click();
        window.URL.revokeObjectURL(url);
      },
      error: (error) => {
        console.error('Error generating PDF:', error);
        // Handle error (show toast/message)
      },
      complete: () => {
        this.loadingService.hide();
      }
    });
  }

  // public generatePDF(): void {
  // // const htmlContent = this.getHtmlContent();

  //   this.apiService.put('common/generatePDF', { document_id:this.itemId }, { responseType: 'blob' }).subscribe(response => {
  //  // this.apiService.post('common/generatePOPDF', { html: htmlContent, company: this.reportData?.company, reportData:this.reportData }, { responseType: 'blob' }).subscribe(response => {
  //  console.log("response:",response)
   
  //     const blob = new Blob([response], { type: 'application/pdf' });
  //     const url = window.URL.createObjectURL(blob);
  //     const link = document.createElement('a');
  //     link.href = url;
  //     let icurrent_date = this.reportData?.order_no;
  //     link.download = 'purchase-order.pdf';
  //    // let icurrent_date = this.reportData?.order_no  + "-" + this.current_date.toISOString().slice(0, 10);
  //    // link.download = 'purchase-order-' + icurrent_date + '.pdf';
  //     link.click();
  //     window.URL.revokeObjectURL(url);
  //   });
  // }

  print(): void {
    // const printContents = document.getElementById('poTable').outerHTML;
    // const printContents = this.content.nativeElement.innerHTML;
    // const originalContents = document.body.innerHTML;
    // document.body.innerHTML = printContents;
    // window.print();
    // document.body.innerHTML = originalContents;
    // window.location.reload();
    this.iconButtonService.printRecord(this.content, 'purchaseorder');
  }
}
