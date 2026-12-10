import { Component, ElementRef, Input, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { TabService } from 'src/app/_services/tab.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { AddcaComponent } from 'src/app/masters/accounts/addca/addca.component';
import { ViewinvoiceComponent } from 'src/app/purchase/ap-invoice/viewinvoice/viewinvoice.component';
import { ViewreceiptComponent } from 'src/app/purchase/goodsreceipt/viewreceipt/viewreceipt.component';
import { ViewdeliveryComponent } from 'src/app/sales/delivery/viewdelivery/viewdelivery.component';
import { ViewinvoiceComponent as Salesinvoicecomponent } from 'src/app/sales/ar-invoice/viewinvoice/viewinvoice.component';
import { FindJournalentryComponent } from 'src/app/finance/journal-entry/find-journalentry/find-journalentry.component';

@Component({
  selector: 'app-viewcontra',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './viewcontra.component.html',
  styleUrl: './viewcontra.component.scss'
})
export class ViewcontraComponent {

  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;

  types = 'contra';
  title: any = 'View Contra';
  btnName: any = 'Ok';
  loading = false;
  editMode = false;

  model: any = {
    is_revese_date: false,
    revese_date: '',
    items: [{ id: '', gl_account_id: '', account_no: '', account_name: '', debit: '', credit: '', gross_value: '' }],
    total_debit: 0,
    total_credit: 0
  };

  @Input() receipt_id: any = '';
  @Input() document_id: any = '';

  @ViewChild('f') ngForm: NgForm;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private toastr: ToastrService,
    private mService: NgbModal,
    private tabService: TabService,
    private contextMenuService: ContextmenuService,
  ) { }

  ngOnInit() {
    const id = this.document_id || this.receipt_id;
    if (id) {
      this.getItemData(id);
    }
  }

  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('contra', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('contra', this.model);
  }

  onRightClick(event: MouseEvent, item: any): void {
    event.preventDefault();
    if (this.contextMenuOptions) {
      this.contextMenu.show(event, item, this.contextMenuOptions);
    }
  }

  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    if (this.contextMainMenuOptions) {
      this.contextMenu.show(event, '', this.contextMainMenuOptions);
    }
  }

  private actionMap: { [key: string]: (item: any) => void } = {
    openRelationshipMap: (item) => this.openRelationshipMap(item),
    delete: (item) => this.delete(item),
  };

  onOptionSelected(data: any): void {
    const option = data.option;
    const item = data.item;
    const action = this.actionMap[option.action];
    if (action) {
      action(item);
    } else {
      console.error(`Action '${option.action}' is not defined in the action map`);
    }
  }

  openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap('contra', this.model.id, 'finance');
  }

  delete(item: any): void {
    // Handle delete action if required
  }

  getItemData(item_id: any) {
    this.apiService.get('contra/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.total_debit = this.formatNumber(this.model.total_debit || 0);
          this.model.total_credit = this.formatNumber(this.model.total_credit || 0);
          this.model.total_amount = this.formatNumber(this.model.total_amount || 0);
          this.initializeContextMenus();
        }
      );
  }

  formatNumber(value: any): string {
    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(2);
    }
    return '';
  }

  viewOriginDetails(origin: any, originNo: any) {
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

  viewDocument(journal_id: any) {
    this.modalService.viewDocument('Journal Entry', journal_id);
  }

  viewAccountLedger(item: any): void {
    const accId = item?.gl_account_id;
    if (!accId) {
      return;
    }

    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'xl',
      centered: true
    };

    const modalRef = this.mService.open(FindJournalentryComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;

    if (item.remarks === 'vendor' || item.remarks === 'Vendor') {
      modalRef.componentInstance.gl_account_id = accId;
      modalRef.componentInstance.bp_id = accId;
      modalRef.componentInstance.bp_type = 'vendor';
      modalRef.componentInstance.title = 'BP Account Ledger';
    } else if (item.remarks === 'Customer' || item.remarks === 'customer') {
      modalRef.componentInstance.gl_account_id = accId;
      modalRef.componentInstance.bp_id = accId;
      modalRef.componentInstance.bp_type = 'customer';
      modalRef.componentInstance.title = 'BP Account Ledger';
    } else {
      modalRef.componentInstance.gl_account_id = accId;
      modalRef.componentInstance.title = 'G/L Account Ledger';
    }
  }

  send() {
    this.ngForm?.onSubmit(undefined);
  }

  back() {
    this.tabService.back('finance/contra', 0);
  }
}