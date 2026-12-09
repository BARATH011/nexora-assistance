import { Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, NgForm, NgModel } from '@angular/forms';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { AddcaComponent } from 'src/app/masters/accounts/addca/addca.component';
import { FindbppComponent } from 'src/app/masters/bpproject/findbpp/findbpp.component';
import { AddpartnerComponent } from 'src/app/masters/businesspartner/addpartner/addpartner.component';
import { BusinesspartnerComponent } from 'src/app/masters/businesspartner/businesspartner.component';
import { ViewinvoiceComponent } from 'src/app/purchase/ap-invoice/viewinvoice/viewinvoice.component';
import { ViewreceiptComponent } from 'src/app/purchase/goodsreceipt/viewreceipt/viewreceipt.component';
import { ViewdeliveryComponent } from 'src/app/sales/delivery/viewdelivery/viewdelivery.component';
import { ViewinvoiceComponent as Salesinvoicecomponent } from 'src/app/sales/ar-invoice/viewinvoice/viewinvoice.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ActivatedRoute, Router } from '@angular/router';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { ToastrService } from 'ngx-toastr';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-add-contra',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-contra.component.html',
  styleUrls: ['./add-contra.component.scss']
})
export class AddContraComponent implements OnInit {
  contraForm: FormGroup;
  model: any = {
    is_revese_date: false,
    revese_date: '',
    c_number: '', 
    items: [{ id: '', gl_account_id: '', account_no: '', account_name: '' }],
    total_debit: 0,
    total_credit: 0,
  };
  searchIconActive: boolean;
  loading = false;
  btnName: any = "Ok";
  @Input() receipt_id: any = { id: '' };
  @Input() modelType: any = 'Card';
  @Output() selectedPayments: EventEmitter<any> = new EventEmitter<any>();
  editMode: boolean;
  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back()
  };
  iconButtonConfig = [
    {
      name: 'Back',
      onclickevent: () => this.back()
    }
  ];
  id: string;
  formChanged: boolean;
  current_date = new Date();
  @ViewChild('f') ngForm: NgForm;
  cost_center_list: any;
  tax_group_list: any;
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  minDate: string = new Date().toISOString().split('T')[0];
  cost_heads_list: any = [];
  
  constructor(
    private fb: FormBuilder,
    private mService: NgbModal,
    private apiService: ApiService,
    public activeModal: NgbActiveModal,
    private toastr: ToastrService,
    private router: Router,
    private route: ActivatedRoute,
    private tabService: TabService,
    private alertService: AlertService,
  ) { }

  ngOnInit() {
    this.route.params.subscribe(params => {
      if (Object.keys(params).length === 0) {
        this.id = '';
      } else {
        this.id = params['id'] || '';
      }
      this.formChanged = false;
      console.log("branchId:", params);
      this.getDropdownData();
      if (this.id == "") {
        this.btnName = "Save";
        this.getNextItem();
        this.model.origin = "CT";
        let posting_date = this.current_date.toISOString().slice(0, 10);
        this.model.posting_date = posting_date;
        this.model.due_date = posting_date;
        this.model.document_date = posting_date;
      }
      else {
        this.editMode = true;
        this.btnName = "Update";
        this.getItemData(this.id);
      }
    });
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
   if (type == "accounts") {
  modalOptions = {
    keyboard: false,
    size: 'lg'
  };
  modalRef = this.mService.open(FindcaComponent, modalOptions);

  modalRef.componentInstance.accountType = 'contra';
  
  modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
    this.model.items[index].gl_account_id = item.id;
    this.model.items[index].account_no = item.account_no;
    this.model.items[index].account_name = item.account_name;
    this.addInput('');
    modalRef.close();
  });
}
    else if (type == "bp_project") {
      modalOptions = {
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindbppComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.bp_project = item;
        this.model.bp_project_id = item.id;
        modalRef.close();
      });
    }
  }

  closeModal() {
    this.activeModal.close();
  }

  getItemData(item_id: any) {
    this.apiService.get('contra/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
        }
      );
  }

  viewItemsDetails(item) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let viewcomp;
    if (item.remarks == 'vendor') {
      viewcomp = AddpartnerComponent;
    }
    else {
      viewcomp = AddcaComponent;
    }
    const modalRef = this.mService.open(viewcomp, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.itemId = item;
  }

  viewOriginDetails(origin, originNo) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let viewcomp;
    if (origin == 'PI') {
      viewcomp = ViewinvoiceComponent;
    }
    else if (origin == 'GRPO') {
      viewcomp = ViewreceiptComponent;
    }
    else if (origin == 'SD') {
      viewcomp = ViewdeliveryComponent;
    }
    else if (origin == 'SI') {
      viewcomp = Salesinvoicecomponent;
    }
    else {
      viewcomp = AddcaComponent;
    }
    const modalRef = this.mService.open(viewcomp, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.receipt_id = originNo;
  }

  back() {
    this.tabService.back('finance/contra', this.tabId);
  }

  getNextItem() {
    this.apiService.get('contra/getNextItem')
      .subscribe(
        data => {
          this.model.id = data.data;
          this.model.origin = "CT";
          this.model.origin_no = data.data;
          this.model.remarks = "CT - " + data.data;
        }
      );
  }

  addInput(item: any) {
    const allItemsHaveIds = this.model.items.every(item => item.item_no != '');
    if (allItemsHaveIds) {
      this.model.items.push(
        { id: '', gl_account_id: '', account_no: '', account_name: '' }
      );
    }
  }

  checkRemaining() {
    let total_debit = this.model.total_debit;
    let total_credit = this.model.total_credit;
    let diff = total_debit - total_credit;
    if (diff > 0) {
      this.model.remaining_credit = diff;
      this.model.remaining_debit = '';
      this.model.total_amount = total_credit;
    }
    else {
      this.model.remaining_credit = '';
      this.model.remaining_debit = diff;
      this.model.total_amount = total_debit;
    }
  }

  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value
    this.model.items[index][field] = val;

    console.log('items:', this.model.items);
    if (field == "debit") {
      let total_debit = this.model.items.reduce((sum, item) => {
        const debitTotal = parseFloat(item.debit) || 0;
        console.log(`Item total: ${debitTotal}`);
        return sum + debitTotal;
      }, 0);
      this.model.total_debit = total_debit;
      this.checkRemaining()
    }
    else if (field == "credit") {
      let total_credit = this.model.items.reduce((sum, item) => {
        const creditTotal = parseFloat(item.credit) || 0;
        console.log(`Item total: ${creditTotal}`);
        return sum + creditTotal;
      }, 0);
      this.model.total_credit = total_credit;
      this.checkRemaining()
    }
    else if (field == "quantity") {
      let quotation_quantity = this.model.items[index]['order_quantity'];
      if (val >= quotation_quantity) {
        this.model.items[index]['order_status'] = 2;
      }
      else if (val < quotation_quantity) {
        this.model.items[index]['order_status'] = 1;
      }
    }
  }

  getTaxRate(code: any): string {
    const uom = this.tax_group_list.find(item => item.id == code);
    return uom ? uom.rate_percentage : '';
  }

  onchangeTaxcode(value: any, index: number, field: string) {
    console.log('items:', value);
    this.model.items[index]['tax_rate'] = this.getTaxRate(value);
  }

  send() { this.ngForm.onSubmit(undefined); }

  saveFormsubmit(f: NgForm) {
    let total_debit = this.model.total_debit;
    let total_credit = this.model.total_credit;
    if (total_debit == 0 || total_credit == 0) {
      this.alertService.showAlert("Accounts", "Enter amount in 'Debit' and 'Credit' columns.");
      return;
    }
    if (total_debit != total_credit) {
      this.alertService.showAlert("Transaction", "Unbalanced Transaction");
      return;
    }
    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = dataModel.id;
    this.saveItem(dataModel);
  }

  saveItem(model: any) {
    this.apiService.post('contra/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            if (this.modelType == "Card")
              this.back();
            else {
              this.selectedPayments.emit('');
              this.activeModal.close();
            }
          }
          else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }

  updateItem(model: any) {
    let itemId = model.id;
    this.apiService.post('contra/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.back();
          } else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          var dataList = data.data;
          this.cost_center_list = dataList?.cost_center_list;
          this.tax_group_list = dataList?.tax_group_list;
          this.cost_heads_list = dataList?.cost_heads_list;
        });
  }

  validateFutureDate(dateModel: NgModel) {
    if (dateModel.value) {
      const selectedDate = new Date(dateModel.value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (selectedDate < today) {
        dateModel.control.setErrors({ pastDate: true });
      } else {
        dateModel.control.setErrors(null);
      }
    }
  }

  getCostHeadKey(costHeadId: number): string {
    return `cost_head_${costHeadId}`;
  }

  getCostHeadCode(costHeadId: number): string {
    return `cost_head_${costHeadId}_code`;
  }

  getCostHeadType(costHeadId: number): string {
    return `cost_head_${costHeadId}_type`;
  }
}