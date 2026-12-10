import { Component, ElementRef, Input, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-purchase-receipt',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './purchase-receipt.component.html',
  styleUrl: './purchase-receipt.component.scss'
})
export class PurchaseReceiptComponent {
  reportData:any = {};
  current_date = new Date();
  buttonConfig =      {
    name: 'Download PDF',
    onclickevent: () => this.generatePDF()
  };
  // reportData = {
  //     docNo: '99531',
  //     docDate: '2023-03-24',
  //     poDate: 'OMN-67486/23-03-2023',
  //     location: 'CAMEROON YARD',
  //     contactPerson: 'John Doe',
  //     tel: '',
  //     otherRef: 'MR#230100398 DTD 08-03-2023, MM#C-25110 DTD 27-02-2023, RIG#191',
  //     items: [
  //       {
  //         slNo: 1,
  //         description: 'SERVICING, CALIBRATION AND RECERTIFICATION OF INSULATION TESTER',
  //         unit: 'EACH',
  //         qty: 1.00,
  //         reference: 'SL#102200549'
  //       }
  //     ],
  //     paymentTerms: '45 DAYS',
  //     deliveryTerms: '1-2 WORKING DAYS FROM YOUR ORDER',
  //     remarks: 'CERTIFICATE:- 27991 Based On Sales Orders 2364.',
  //     preparedBy: '',
  //     checkedBy: '',
  //     recipientSignature: ''
  //   };
    
  @Input() id:any;
  @Input() state: any;
      @Input('itemId') itemId!: number;
      @Input('tabId') tabId!: number;
      @Input('tabFlg') tabFlg!: number;
    @ViewChild('content', { static: false }) content: ElementRef;
  
    constructor(private apiService : ApiService,
      private route: ActivatedRoute,
      private router: Router,
    ) { }

     

  ngOnInit(): void {
    this.route.params.subscribe(params => {
              
      if (Object.keys(params).length === 0) {
        this.id = '';
      } else {
        this.id = params['id'] || '';
      }
     
    console.log("branchId:", params);
     
       this.getReportData(this.id)
    });
  }


  getReportData(id:any): void {
           
    //this.apiService.get('purchaseinvoice/'+invoice_id)
    this.apiService.get('purchasereceipt/'+id)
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
        let icurrent_date = this.id+"-"+this.current_date.toISOString().slice(0, 10);
        link.download = 'purchase-receipt-'+icurrent_date+'.pdf';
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
  