import { Component, ElementRef, Input, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import * as numberToWords from 'number-to-words';

@Component({
  selector: 'app-sales-order',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './sales-order.component.html',
  styleUrl: './sales-order.component.scss'
})
export class SalesOrderComponent {
  @ViewChild('content', { static: false }) content: ElementRef;

  buttonConfig =      {
    name: 'Download PDF',
    onclickevent: () => this.generatePDF()
  };

  quotation: any = {
    number: '12345',
    date: '2024-08-13',
    customer: {
      name: 'John Doe',
      address: '123 Main St, Anytown, USA',
      email: 'john.doe@example.com',
      phone: '555-1234'
    },
    items: [
      { description: 'Product A', quantity: 2, unitPrice: 50 },
      { description: 'Product B', quantity: 1, unitPrice: 150 },
    ],
    subtotal: 250,
    taxRate: 5,
    tax: 12.5,
    total: 262.5
  };

  orderDetails = [
    {
      description: "SERVICING, CALIBRATION & RECERTIFICATION",
      quantity: "1 EACH",
      unitPrice: "18.000",
      tax: "5.000",
      total: "18.000",
    },
    {
      description:
        "CLAMP METER, SLFS-ODN-101, UNIT SELECT KNOB IS DAMAGED AND NOT FUNCTIONING PROPERLY, CALIBRATION RECERTIFIED, RETURNED.",
      quantity: "1 EACH",
      unitPrice: "0.000",
      tax: "5.000",
      total: "0.000",
    },
  ];

  totalBeforeTax = "OMR 18.000";
  totalTax = "OMR 0.900";
  totalAmount = "OMR 18.900";
  @Input() id:any;
  reportData: any;
  current_date: any=new Date();
  @Input() state: any;
      @Input('itemId') itemId!: number;
      @Input('tabId') tabId!: number;
      @Input('tabFlg') tabFlg!: number;
      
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

  setAmountInWords(amount: number) {
    const words = numberToWords.toWords(amount); // Converts number to words
    return `${this.capitalizeFirstLetter(words)} Only`;
  }

  capitalizeFirstLetter(text: string) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  getReportData(id:any): void {
           
    //this.apiService.get('purchaseinvoice/'+invoice_id)
    this.apiService.get('salesorder/'+id)
    .subscribe(
        data => {
           
          this.reportData = data.data;
        
        });
  
  }

  public getHtmlContent(): string {
    const contentHtml = this.content.nativeElement.innerHTML;
    const styles = `
    <style>
    .quotation-container {
      width: 80%;
      margin: 0 auto;
      font-family: Arial, sans-serif;
      color: #333;
    }
    
    header {
      text-align: center;
      margin-bottom: 20px;
    }
    
    .company-details {
      text-align: left;
    }
    .customer-details{
      text-align: right;
    }
    
    section {
      margin-bottom: 20px;
    }
    .table-bottom-highlight{
      _border: 0px;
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
    
    .text-right {
      text-align: right;
    }
    
    footer {
      text-align: center;
      margin-top: 20px;
    }
    .terms-container {
      padding: 20px;
      font-family: Arial, sans-serif;
      color: #333;
    }
    
    .terms-container h1 {
      font-size: 24px;
      margin-bottom: 20px;
      text-align: center;
      color: #444;
    }
    
    .terms-container h2 {
      font-size: 15px;
      margin-top: 20px;
      margin-bottom: 10px;
      color: #555;
    }
    
    .terms-container p {
      margin-bottom: 10px;
      line-height: 1.6;
    }
    
    .terms-container ul {
      margin-left: 20px;
      list-style-type: disc;
    }
    
  
    .header {
      display: flex;
      justify-content: space-between;
  }
  .header .left, .header .right {
      width: 48%;
  }
  .header .left p, .header .right p {
      margin: 2px 0;
  }
  .header .left .title {
      font-weight: bold;
      font-size: 15px;
  }
  .header .right {
      text-align: right;
  }
  .header .right p {
      margin: 4px 0;
  }
  .document-details {
      margin-top: 20px;
      display: flex;
      justify-content: space-between;
  }
  .document-details .left {
      width: 48%;
  }
  .document-details .right {
      width: 48%;
      text-align: right;
  }
  .document-details .right p {
      margin: 4px 0;
  }
  .highlight {
      font-weight: bold;
      color: #0000FF;
  }
  
  ul li {
      list-style: none;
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
      link.download = 'sales-order-'+icurrent_date+'.pdf';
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
