
import { Component, ElementRef, Input, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { TabService } from 'src/app/_services/tab.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-jobacard-sheet',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './jobacard-sheet.component.html',
  styleUrl: './jobacard-sheet.component.scss'
})
export class JobacardSheetComponent {


  // deliveryOrder = {
  //   docNo: '99531',
  //   docDate: '2023-03-24',
  //   poDate: 'OMN-67486/23-03-2023',
  //   location: 'CAMEROON YARD',
  //   contactPerson: 'John Doe',
  //   tel: '',
  //   otherRef: 'MR#230100398 DTD 08-03-2023, MM#C-25110 DTD 27-02-2023, RIG#191',
  //   items: [
  //     {
  //       slNo: 1,
  //       description: 'SERVICING, CALIBRATION AND RECERTIFICATION OF INSULATION TESTER',
  //       unit: 'EACH',
  //       qty: 1.00,
  //       reference: 'SL#102200549'
  //     }
  //   ],
  //   paymentTerms: '45 DAYS',
  //   deliveryTerms: '1-2 WORKING DAYS FROM YOUR ORDER',
  //   remarks: 'CERTIFICATE:- 27991 Based On Sales Orders 2364.',
  //   preparedBy: '',
  //   checkedBy: '',
  //   recipientSignature: ''
  // };
  @Input() id: any;

  @ViewChild('content', { static: false }) content: ElementRef;
  reportData: any = {
    "id": '',
    "customer_id": '',
    "delivery_no": '',
    "status": "Open",
    "delivery_date": "",
    "posting_date": "",
    "name": "",
    "contact_person_id": null,
    "customer_ref_no": null,
    "payment_term_id": '1',
    "bp_project_id": '2',
    "sales_emp_id": '4',
    "owner_id": '',
    "sub_total": 0,
    "discount_percent": null,
    "discount": 0,
    "tax": 0,
    "total": 0,
    "freight": null,
    "remarks": "",
    "is_active": 1,
    "owner": {
      "id": 4,
      "first_name": "",
      "middle_name": null,
      "last_name": "",
      "emp_no": "",
      "emp_code": "",
      "ex_emp_no": null,

      "name": ""
    },
    "customer": {

      "code": "",
      "code1": "",
      "name": "",

      "contactPersons": []
    },
    "bp_project": {

    },
    "items": [
      {
        "id": '',
        "delivery_id": '',
        "item_id": '',
        "item_no": "10100001",
        "quantity": '',
        "unit_price": '',
        "cog_distr_rule": "",
        "discount": null,
        "distr_rule": "",
        "tax_code": null,
        "total": '',
        "uom_code": "",

        "cost_center_id": '0',
        "remarks": "",

        "tax_rate": '',
        "tax_amount": '',
        "warehouse_id": null,
        "order_status": '',
        "order_quantity": '',
        "item_name": "",
        "item_code": ""
      },

    ],
    "attachments_list": [],
    "payment_terms": {

    },
    "freight_charges": [],
    "company": {
      "id": 1,
      "company_name": "Cprofit",
      "address": "Oman",

      "full_address": ""
    }
  };

  buttonConfig = {
    name: 'Download PDF',
    onclickevent: () => this.generatePDF()
  };
  current_date: any = new Date();
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  constructor(private apiService: ApiService,
    private route: ActivatedRoute,
    private router: Router,
    private iconButtonService: IconButtonService,
    private tabService: TabService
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
    //this.router.navigateByUrl('maintenance/job-card');
    this.tabService.back('maintenance/job-card', this.tabId);
  }

  getReportData(id: any): void {

    //this.apiService.get('purchaseinvoice/'+invoice_id)
    this.apiService.get('jobcard/' + id)
      .subscribe(
        data => {

          this.reportData = data.data;

        });

  }

  getActivityName() {
    return this.reportData.activities.map((item) => item.activity_name).join('<br>');;
  }
  getWorkDescription() {
    return this.reportData.activities.map((item) => item.work_description).join('<br>');;
  }
  getActivityRemarks() {
    return this.reportData.activities.map((item) => item.remarks).join('<br>');;
  }
  getSparepartsItem() {
    return this.reportData.items.map((item) => item.item_name).join('<br>');;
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

.table-bottom-highlight th,
.table-bottom-highlight td {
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
  /* Keep left border */
  border-right: 1px solid #000;
  /* Keep right border */
  padding: 8px;
  text-align: left;
}

/* Ensure the last row has a bottom border */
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

    this.apiService.post('common/generateCompanyPDF', { html: htmlContent, company: this.reportData?.company }, { responseType: 'blob' }).subscribe(response => {
      const blob = new Blob([response], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      let icurrent_date = this.itemId + "-" + this.current_date.toISOString().slice(0, 10);
      link.download = 'jobcard-sheet-' + icurrent_date + '.pdf';
      link.click();
      this.back();
      window.URL.revokeObjectURL(url);
    });
  }

  print(): void {
    // const printContents = document.getElementById('poTable').outerHTML;
    // const printContents = this.content.nativeElement.innerHTML;
    //  const originalContents = document.body.innerHTML;
    //  document.body.innerHTML = printContents;
    //  window.print();
    //  document.body.innerHTML = originalContents;
    //  window.location.reload();
    this.iconButtonService.printRecord(this.content, 'jobcard');
  }
}
