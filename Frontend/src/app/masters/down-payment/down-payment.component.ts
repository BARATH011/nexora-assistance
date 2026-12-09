import { ChangeDetectorRef, Component, EventEmitter, Input, NgZone, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { TabService } from 'src/app/_services/tab.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-down-payment',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './down-payment.component.html',
  styleUrl: './down-payment.component.scss'
})
export class DownPaymentComponent {

  title: any = "Advance Documents";

  btnName: any = "Ok";
  loading = false;
  returnUrl: string | undefined;
  @Input() advance_payment: any[] = [];
  @Input() module_type: any = 'purchase';
  @Input() screen_type: any;
  @Input() customer_id: any;
  @Input() document_id: any;

  @Output() selectDocument = new EventEmitter<any>();
  tax_group_list: any = []
  @ViewChild('f') ngForm: NgForm;
  total_amount: any;
  total_tax_amount: any;
  total_gross_amount: any;
  default_tax_code: string;
  status_list: any = [
    { id: 1, name: 'Open' },
    { id: 2, name: 'Closed' }
  ];
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private mService: NgbModal,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private activeModel: NgbActiveModal,
    private tabService: TabService,
  ) { }

  ngOnInit() {

    //this.getAdvancePayment();
    this.updateTotal();
  }

  send() {
  //  let advancePay = this.advance_payment.filter(item=> item.is_selected).map(item=>item);
    const payload = {
      advance_payment: this.advance_payment,
      down_payment: this.total_amount
    };
    this.selectDocument.emit(payload);
    this.activeModel.close();
  }

  onInputChange(event: any, index: number, field: string) {
    if (field == "is_selected") {
      //this.model.items.forEach(i => i.approved_quote = false);
      let val = event.target.checked;
      this.advance_payment[index][field] = val;

    }
    
     
    else if (field == "amount") {
       let val = event.target.value
    this.advance_payment[index][field] = val;

    console.log('items:', this.advance_payment);
      let total_advance_amount = this.advance_payment[index]['total_advance_amount'];
      if (val >= total_advance_amount) {
        this.advance_payment[index]['payment_status'] = 2;
      }
      else if (val < total_advance_amount) {
        this.advance_payment[index]['payment_status'] = 1;
      }
      this.advance_payment[index]['remaining_amount'] = total_advance_amount - val;
    }  
    this.updateTotal();
  }


  getAdvancePayment() {
    let url: any;
    if (this.module_type == "sales") {
      if (this.screen_type == "Sales") {
        url = 'salesdelivery/getSalesdeliveryAdvancePayment/' + this.document_id;
      }
      else {
        url = 'salesorder/getSalesorderAdvancePayment/' + this.document_id;
      }

    }
    else if (this.module_type == "purchase") {
    
      if (this.screen_type == "purchase_order") {
        url = 'purchaseorder/getPurchaseorderAdvancePayment/' + this.document_id;
      }
      else if( this.screen_type == "purchase_receipt"){
        url = 'purchasereceipt/getPurchasereceiptAdvancePayment/' + this.document_id;
      }
    }
    this.apiService.get(url)
      .subscribe(
        data => {
          //const dataList = data.data;
          this.advance_payment = data.data;
          this.updateTotal();
        },
        error => {
          // Handle error here if needed
          console.error('Error fetching freight data', error);
        }
      );
  }


  updateTotal(): void {
    this.total_amount = this.advance_payment.filter(item => item.is_selected).reduce((total, item) => total + parseFloat(item.amount || 0), 0);

  }

   getStatus(status: any): string {

    const uom = this.status_list?.find(item => item.id == status);
    return uom ? uom.name : '';
  }

   
}
