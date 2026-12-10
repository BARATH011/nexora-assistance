import { ChangeDetectorRef, Component, EventEmitter, Input, NgZone, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-view-down-payment',
  // standalone: true,
  // imports: [],
  templateUrl: './view-down-payment.component.html',
  styleUrl: './view-down-payment.component.scss'
})
export class ViewDownPaymentComponent {
  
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
       this.total_amount = this.advance_payment.reduce((total, item) => total + parseFloat(item.amount || 0), 0);

    //  console.table(this.advance_payment);
  
    }
    closeModal() {
    this.activeModel.close();
  }
}
