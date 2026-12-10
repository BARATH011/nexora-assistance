import { Component, Input, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormArray } from '@angular/forms';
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
import { ViewtransferComponent } from 'src/app/material/transfer/viewtransfer/viewtransfer.component';
import { ViewreceiptComponent as Viewmaterialreciptcomponent } from 'src/app/material/mreceipt/viewreceipt/viewreceipt.component';
import { ViewissueComponent } from 'src/app/material/issue/viewissue/viewissue.component';
import { ViewreturnComponent } from 'src/app/purchase/goodsreturn/viewreturn/viewreturn.component';
import { ViewcreditComponent as SalescreditComponent } from 'src/app/sales/creditmemo/viewcredit/viewcredit.component';
import { ViewreturnComponent as SalesreturnComponent } from 'src/app/sales/returnrequest/viewreturn/viewreturn.component';
import { DecimalPipe } from '@angular/common';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { ViewIncomingComponent } from 'src/app/banking/incoming-payments/view-incoming/view-incoming.component';
import { ViewOutgoingComponent } from 'src/app/banking/outgoing-payments/view-outgoing/view-outgoing.component';
import { ModalService } from 'src/app/_services/modal.service';

@Component({
  selector: 'app-viewjournal',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './viewjournal.component.html',
  styleUrls: ['./viewjournal.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe]
})
export class ViewjournalComponent implements OnInit {
  journalForm: FormGroup;
  model: any = { j_number: '', items: [] };
  searchIconActive: boolean;
  title: any = "Journal Entry";
  loading = false;
  btnName: any = "Ok";
  @Input() document_id: any = { id: '' };
  editMode: boolean;
  cost_heads_list: any = [];
  constructor(private fb: FormBuilder,
    private mService: NgbModal,
    private apiService: ApiService,
    public activeModal: NgbActiveModal,
    private modalService: ModalService,
  ) {

  }

  ngOnInit() {
    this.getDropdownData();
    if (this.document_id == "") {
      this.title = "Add Purhcase Invoice";
      this.btnName = "Save";


    }
    else {

      this.title = "View Journal Entry";
      this.editMode = false;
      this.btnName = "Ok";

      this.getItemData(this.document_id);




    }

    // this.journalForm = <FormGroup>this.fb.group({

    //   number: [2],
    //   postingDate: ['11.06.24'],
    //   dueDate: ['11.06.24'],
    //   docDate: ['11.06.24'],
    //   remarks: ['Goods Receipt PO - 111'],
    //   origin: ['PD'],
    //   originNo: [1],
    //   transNo: [2],
    //   transCode: [''],
    //   ref1: ['1'],
    //   ref2: [''],
    //   ref3: [''],
    //   entries: this.fb.array([
    //     this.createEntry(),

    //   ])
    // });
  }

  // createEntry(): FormGroup {
  //   return this.fb.group({
  //     glAcctNo: [''],
  //     glAcctName: [''],
  //     debit: [''],
  //     credit: [''],
  //     debitSC: [''],
  //     creditSC: [''],
  //     remarks: [''],
  //     taxGroup: [''],
  //     taxAmount: [''],
  //     grossValue: [''],
  //     baseAmount: [''],
  //     cost_center_id: ['']
  //   });
  // }

  // get entries(): FormArray {
  //   return this.journalForm.get('entries') as FormArray;
  // }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "bp_project") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindbppComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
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
    this.apiService.get('journalentry/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.total_amount = parseFloat(this.model.total_amount).toFixed(3);
        }
      );
  }

  viewItemsDetails(item) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'xl'
    };
    let viewcomp;
if (item.remarks === 'vendor' || item.remarks === 'Vendor' || item.remarks === 'Customer' || item.remarks === 'Supplier') {
  viewcomp = AddpartnerComponent;
}
    else {
      viewcomp = AddcaComponent;
    }
    console.log("item:", item)
    const modalRef = this.mService.open(viewcomp, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.modelType = 'Model'
    modalRef.componentInstance.itemId = item.gl_account_id;
  }

  viewOriginDetails(origin, originNo) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'xl'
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
    else if (origin == 'MT') {
      viewcomp = ViewtransferComponent;
    }
    else if (origin == 'MR') {
      viewcomp = Viewmaterialreciptcomponent;
    }
    else if (origin == 'MI') {
      viewcomp = ViewissueComponent;
    }
    else if (origin == 'PR') {
      viewcomp = ViewreturnComponent;
    }
    else if (origin == 'SCM') {
      viewcomp = SalescreditComponent;
    }
    else if (origin == 'SR') {
      viewcomp = SalesreturnComponent;
    }
    else if (origin == 'IP') {
      viewcomp = ViewIncomingComponent;
    }
    else if (origin == 'OP') {
      viewcomp = ViewOutgoingComponent;
    }
    else {
      viewcomp = AddcaComponent;
    }
    const modalRef = this.mService.open(viewcomp, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = originNo;
  }
  sumOfDebit(): number {
    if (!this.model?.items) return 0;

    return this.model.items.reduce((total, item) => {
      // Assuming each item has a 'debit' property
      return total + (Number(item.debit) || 0);
    }, 0);
  }

  sumOfCredit(): number {
    if (!this.model?.items) return 0;

    return this.model.items.reduce((total, item) => {
      // Assuming each item has a 'credit' property
      return total + (Number(item.credit) || 0);
    }, 0);
  }

    sumOfDebitSC(): number {
    if (!this.model?.items) return 0;

    return this.model.items.reduce((total, item) => {
      // Assuming each item has a 'debit' property
      return total + (Number(item.debit_sc) || 0);
    }, 0);
  }

  sumOfCreditSC(): number {
    if (!this.model?.items) return 0;

    return this.model.items.reduce((total, item) => {
      // Assuming each item has a 'credit' property
      return total + (Number(item.credit_sc) || 0);
    }, 0);
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;

          // this.cost_center_list = dataList?.cost_center_list;

          // this.tax_group_list = dataList?.tax_group_list;
          this.cost_heads_list = dataList?.cost_heads_list;
          //  console.log('this.country_list:'+JSON.stringify(this.country_list));
        });
  }

  // Add these methods to your component class

sumOfDebitFC(): number {
  return this.model.items?.reduce((sum, item) => sum + (parseFloat(item.debit_fc) || 0), 0) || 0;
}

sumOfCreditFC(): number {
  return this.model.items?.reduce((sum, item) => sum + (parseFloat(item.credit_fc) || 0), 0) || 0;
}

viewControlAccountDetails(entry) {
  const modalOptions: NgbModalOptions = {
    backdrop: 'static',
    keyboard: false,
    size: 'xl'
  };
  
  // Check if control_account_id exists
  if (entry.control_account_id) {

    const modalRef = this.mService.open(AddcaComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.modelType = 'Model';
    modalRef.componentInstance.itemId = entry.control_account_id;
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

  // Cancelling a Direct Journal posts a new journal entry that reverses
  // (flips debit/credit of) this journal's accounting lines, so a reason is required.
  cancelItem() {
    this.modalService.cancelEntryWithReason(this, 'journalentry', this.model.id, () => {
      this.getItemData(this.document_id);
    });
  }
}
