import { Component, ElementRef, Input, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import * as numberToWords from 'number-to-words';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-purchase-order',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './purchase-order.component.html',
  styleUrl: './purchase-order.component.scss'
})
export class PurchaseOrderComponent {

  reportData: any = {};
  current_date = new Date();
  buttonConfig = {
    name: 'Download PDF',
    onclickevent: () => this.generatePDF()
  };

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input() id: any;

  @ViewChild('content', { static: false }) content: ElementRef;

  constructor(private apiService: ApiService,
    private route: ActivatedRoute,
    private router: Router,
    private tabService: TabService
  ) { }



  ngOnInit(): void {


    this.getReportData(this.itemId)

  }

  ngAfterViewInit(): void {
    setTimeout(() => {
    // this.back();
      //this.generatePDF();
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
    //alert(1);

    //this.apiService.get('purchaseinvoice/'+invoice_id)
    this.apiService.get('purchaseorder/' + id)
      .subscribe(
        data => {

          this.reportData = data.data;

        });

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
          display: flex;
          justify-content: space-between;
          border-bottom: 1px solid #000;
          padding-bottom: 10px;
          margin-bottom: 10px;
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
    const htmlContent = this.getHtmlContent();

    this.apiService.post('common/generatePDF', { html: htmlContent }, { responseType: 'blob' }).subscribe(response => {
      const blob = new Blob([response], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      let icurrent_date = this.itemId + "-" + this.current_date.toISOString().slice(0, 10);
      link.download = 'purchase-order-' + icurrent_date + '.pdf';
      link.click();
      window.URL.revokeObjectURL(url);
    });
  }

  print(): void {
    // const printContents = document.getElementById('poTable').outerHTML;
    const printContents = this.content.nativeElement.innerHTML;
    const originalContents = document.body.innerHTML;
    document.body.innerHTML = printContents;
    window.print();
    document.body.innerHTML = originalContents;
    window.location.reload();
  }
}
