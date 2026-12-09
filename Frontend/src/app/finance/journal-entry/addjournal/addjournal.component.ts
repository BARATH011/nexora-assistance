import { ChangeDetectorRef, Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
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
import { ModalService } from 'src/app/_services/modal.service';
import { TabService } from 'src/app/_services/tab.service';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { SapMultiPasteData } from 'src/app/_directive/sap-multi-paste.directive';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Component({
  selector: 'app-addjournal',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './addjournal.component.html',
  styleUrls: ['./addjournal.component.scss']
})
export class AddjournalComponent implements OnInit {
  journalForm: FormGroup;
  model: any = {
    is_revese_date: false,
    revese_date: '',
    j_number: '', items: [{ id: '', gl_account_id: '', account_no: '', account_name: '', type: 'gl_account', branch_id: null }],
    total_debit: 0,
    total_credit: 0,
    journal_remarks: '',
    bill_no: '',
    bill_date: '',
  };
  searchIconActive: boolean;
  //title :any = "Journal Entry";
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
  company_list: any;
  glAccountList: any[] = [];
  bpList: any[] = [];
  constructor(private fb: FormBuilder,
    private mService: NgbModal,
    private apiService: ApiService,
    public activeModal: NgbActiveModal,
    private toastr: ToastrService,
    private router: Router,
    private route: ActivatedRoute,
    private tabService: TabService,
    private alertService: AlertService,
    private modalService: ModalService,
    private cdr: ChangeDetectorRef,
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
        // this.title = "Add Journal Entry";
        this.btnName = "Save";
        this.getNextItem();
        this.model.origin = "JE";
        let posting_date = this.current_date.toISOString().slice(0, 10);
        this.model.posting_date = posting_date;
        this.model.due_date = posting_date;
        this.model.document_date = posting_date;
        //this.model.valid_until = this.addOneMonth(this.current_date);
      }
      else {
        //this.title = "Edit Journal Entry";
        this.editMode = true;
        this.btnName = "Update";
        this.getItemData(this.id);

      }

    });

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

    if (type == "accounts") {
      // Get the current item
      const currentItem = this.model.items[index];

      // Check the type of the current item, default to 'gl_account' if not set
      const itemType = currentItem?.type || 'gl_account';

      console.log('🔍 Item type for search:', itemType);
      console.log('📦 Current item:', currentItem);

      if (itemType === 'businesspartner') {
        // Open Business Partner modal
        console.log('🚀 Opening Business Partner modal');
        modalRef = this.mService.open(FindpartnerComponent, modalOptions);
        modalRef.componentInstance.modalRef = modalRef;
        modalRef.componentInstance.partner_type = 'All';
        modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
          console.log('🔄 Business Partner selected:', item);

          // Update the item with business partner data
          this.model.items[index].gl_account_id = item.id;
          this.model.items[index].account_no = item.code || item.id;
          this.model.items[index].account_name = item.name;
          this.model.items[index].partner_id = item.id;
          this.model.items[index].partner_type = item.partner_type;

          // Auto-fill the opposite amount from the previous row
          this.autoFillOppositeAmount(index);

          // Add new row if needed
          this.addInput('');

          // Add new row if needed
          this.addInput('');
          modalRef.close();
        });
      } else {
        // Existing GL Account modal logic
        console.log('🚀 Opening GL Account modal');
        modalRef = this.mService.open(FindcaComponent, modalOptions);
        modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
          console.log('🔄 GL Account selected:', item);
          this.model.items[index].gl_account_id = item.id;
          this.model.items[index].account_no = item.account_no;
          this.model.items[index].account_name = item.account_name;
          this.model.items[index].partner_id = null;

          // Auto-fill the opposite amount from the previous row
          this.autoFillOppositeAmount(index);

          this.addInput('');
          modalRef.close();
        });
      }
    }
    else if (type == "bp_project") {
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

  onTypeChange(index: number): void {
    console.log('🔄 Type changing for index:', index);
    const item = this.model.items[index];

    if (!item) {
      console.error('Item not found at index:', index);
      return;
    }

    console.log('Current type:', item.type);
    console.log('Full item:', item);

    // Clear account data when switching types
    item.gl_account_id = null;
    item.account_no = '';
    item.account_name = '';
    item.partner_id = null;
    item.partner_type = null;

    // Reset tax-related fields if needed
    item.tax_code = null;
    item.tax_amount = 0;
    item.gross_value = 0;
    item.bas_amount = 0;

    console.log('✅ Type changed to:', item.type);
  }
  closeModal() {
    this.activeModal.close();

  }

  getItemData(item_id: any) {
    this.apiService.get('journalentry/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.journal_remarks = data.data.journal_remarks || '';
          this.model.bill_no = data.data.bill_no || '';
          this.model.bill_date = data.data.bill_date ? String(data.data.bill_date).slice(0, 10) : '';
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
    //this.router.navigateByUrl('finance/journal-entry');
    this.tabService.back('finance/journal-entry', this.tabId);
  }

  // Cancelling a Direct Journal posts a new journal entry that reverses
  // (flips debit/credit of) this journal's accounting lines, so a reason is required.
  cancelItem() {
    this.modalService.cancelEntryWithReason(this, 'journalentry', this.model.id, () => {
      this.getItemData(this.id);
    });
  }

  getNextItem() {
    this.apiService.get('journalentry/getNextItem')
      .subscribe(
        data => {
          this.model.id = data.data;
          this.model.origin = "JE";
          this.model.origin_no = data.data;
          this.model.remarks = "JE - " + data.data;
          this.model.journal_remarks = '';
        }
      );
  }

  addInput(item: any) {
    const lastItem = this.model.items[this.model.items.length - 1];
    const lastItemHasAccount = lastItem && lastItem.account_no && lastItem.account_no !== '';

    // Only add a new blank row if the last row already has an account/BP selected.
    // This prevents duplicate empty rows from repeated triggers (e.g. pressing Enter
    // in Debit/Credit fields, or selecting an account) when a blank row already exists.
    if (lastItemHasAccount) {
      // New row inherits the Type of the row above it, instead of always defaulting to G/L Account
      const inheritedType = lastItem.type || 'gl_account';
      this.model.items.push(
        { id: '', gl_account_id: '', account_no: '', account_name: '', type: inheritedType, branch_id: null }
      );
    }
  }

  private round2(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

  checkRemaining() {
    let total_debit = this.model.total_debit;
    let total_credit = this.model.total_credit;
    let diff = this.round2(total_debit - total_credit);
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
    // this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    //  this.updateGrandTotal();
    if (field == "debit") {
      let total_debit = this.model.items.reduce((sum, item) => {
        const debitTotal = parseFloat(item.debit) || 0;
        console.log(`Item total: ${debitTotal}`);
        return sum + debitTotal;
      }, 0);
      this.model.total_debit = this.round2(total_debit);
      this.checkRemaining()
    }
    else if (field == "credit") {
      let total_credit = this.model.items.reduce((sum, item) => {
        const creditTotal = parseFloat(item.credit) || 0;
        console.log(`Item total: ${creditTotal}`);
        return sum + creditTotal;
      }, 0);
      this.model.total_credit = this.round2(total_credit);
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

    console.log('items:', value);
    //this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    //this.updateGrandTotal();
  }

  send() { this.ngForm.onSubmit(undefined); }
  saveFormsubmit(f: NgForm) {

    let total_debit = this.model.total_debit;
    let total_credit = this.model.total_credit;
    if (total_debit == 0 || total_credit == 0) {

      this.alertService.showAlert("Accounts", "Enter amount in  'Debit' and 'Credit' columns .");
      return;
    }
    if (total_debit != total_credit) {
      this.alertService.showAlert("Transaction", "Unbalanced Transcation");
      return;
    }
    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = dataModel.id;
    this.saveItem(dataModel);

    // if(itemId == "" || itemId == undefined)
    //   {
    //     this.saveItem(dataModel);
    //   }
    //   else 
    //   {

    //     this.updateItem(dataModel);
    //   }


  }

  saveItem(model: any) {

    this.apiService.post('journalentry/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            // this.masterService.setDataList(data.data);
            if (this.modelType == "Card")
              this.back();
            else {
              this.selectedPayments.emit('');
              this.activeModal.close();
            }
            //this.modalService.close();
            // 
          }
          else {
            this.toastr.success(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('journalentry/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            // this.masterService.setDataList(data.data);
            this.back();
            //this.modalService.close();
            // this.activeModal.close();
          } else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;

          this.cost_center_list = dataList?.cost_center_list;

          this.tax_group_list = dataList?.tax_group_list;
          this.cost_heads_list = dataList?.cost_heads_list;
          this.company_list = dataList?.branchshowroom_list || [];
          //  console.log('this.country_list:'+JSON.stringify(this.country_list));
        });
  }

  validateFutureDate(dateModel: NgModel) {
    if (dateModel.value) {
      const selectedDate = new Date(dateModel.value);
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Reset time part for accurate comparison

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

  autoFillOppositeAmount(index: number): void {
    if (index > 0) {
      const previousItem = this.model.items[index - 1];
      const currentItem = this.model.items[index];

      const prevDebit = parseFloat(previousItem.debit) || 0;
      const prevCredit = parseFloat(previousItem.credit) || 0;

      const currDebit = parseFloat(currentItem.debit) || 0;
      const currCredit = parseFloat(currentItem.credit) || 0;

      // Previous row had Debit -> fill this row's Credit
      if (prevDebit > 0 && currCredit === 0) {
        currentItem.credit = prevDebit;
      }
      // Previous row had Credit -> fill this row's Debit
      else if (prevCredit > 0 && currDebit === 0) {
        currentItem.debit = prevCredit;
      }

      // Recalculate totals (same formula used in onInputChange)
      let total_debit = this.model.items.reduce((sum, item) => sum + (parseFloat(item.debit) || 0), 0);
      this.model.total_debit = this.round2(total_debit);

      let total_credit = this.model.items.reduce((sum, item) => sum + (parseFloat(item.credit) || 0), 0);
      this.model.total_credit = this.round2(total_credit);

      this.checkRemaining();
    }
  }

  private normalize(val: any): string {
    return (val || '').toString().trim().toLowerCase();
  }

  loadMasterData(callback?: () => void) {
    const glReq = this.apiService.get('caccount/getAllActive');
    const bpReq = this.apiService.get('businesspartner');

    forkJoin([glReq.pipe(catchError(() => of({ data: [] }))), bpReq.pipe(catchError(() => of({ data: [] })))]).subscribe(
      ([glRes, bpRes]: any[]) => {
        this.glAccountList = glRes?.data || [];
        this.bpList = bpRes?.data || [];
        if (callback) callback();
      }
    );
  }

  onAccountsMultiPaste(data: SapMultiPasteData) {
    if (!data || !data.items || data.items.length === 0) return;

    if (!this.glAccountList || this.glAccountList.length === 0 || !this.bpList || this.bpList.length === 0) {
      this.loadMasterData(() => {
        this.processJournalPaste(data);
      });
    } else {
      this.processJournalPaste(data);
    }
  }

  private processJournalPaste(data: SapMultiPasteData) {
    const rawCodes = data.items;
    const startIndex = data.startIndex;
    const currentTargetType = this.model.items[startIndex]?.type || 'gl_account';

    const existingAccounts = new Set<string>();
    (this.model.items || []).forEach((row: any, idx: number) => {
      if (idx !== startIndex) {
        if (row.account_no) existingAccounts.add(this.normalize(row.account_no));
      }
    });

    const validNewItems: any[] = [];
    const skippedDuplicates: string[] = [];
    const notFoundCodes: string[] = [];
    const seenInPaste = new Set<string>();

    for (const code of rawCodes) {
      const normCode = this.normalize(code);
      if (!normCode) continue;

      if (existingAccounts.has(normCode) || seenInPaste.has(normCode)) {
        skippedDuplicates.push(code);
        continue;
      }

      // Check based on current target type first, fallback to other type
      let foundAccount: any = null;
      let isBp = false;

      if (currentTargetType === 'businesspartner') {
        foundAccount = (this.bpList || []).find((bp: any) =>
          this.normalize(bp.code) === normCode || this.normalize(bp.name) === normCode
        );
        if (foundAccount) {
          isBp = true;
        } else {
          foundAccount = (this.glAccountList || []).find((acc: any) =>
            this.normalize(acc.account_no) === normCode || this.normalize(acc.account_name) === normCode || this.normalize(acc.code) === normCode
          );
          if (foundAccount) isBp = false;
        }
      } else {
        foundAccount = (this.glAccountList || []).find((acc: any) =>
          this.normalize(acc.account_no) === normCode || this.normalize(acc.account_name) === normCode || this.normalize(acc.code) === normCode
        );
        if (foundAccount) {
          isBp = false;
        } else {
          foundAccount = (this.bpList || []).find((bp: any) =>
            this.normalize(bp.code) === normCode || this.normalize(bp.name) === normCode
          );
          if (foundAccount) isBp = true;
        }
      }

      if (!foundAccount) {
        notFoundCodes.push(code);
        continue;
      }

      seenInPaste.add(normCode);
      validNewItems.push({ data: foundAccount, isBp });
    }

    if (skippedDuplicates.length > 0) {
      this.toastr.error(`Duplicate accounts/partners skipped: ${skippedDuplicates.join(', ')}`, 'Validation Error');
    }
    if (notFoundCodes.length > 0) {
      this.toastr.warning(`Accounts/partners not found: ${notFoundCodes.join(', ')}`, 'Warning');
    }

    if (validNewItems.length === 0) return;

    const createRow = (itemObj: any) => {
      const { data: itemData, isBp } = itemObj;
      return {
        id: '',
        gl_account_id: itemData.id,
        account_no: isBp ? (itemData.code || itemData.id) : (itemData.account_no || itemData.code || ''),
        account_name: isBp ? itemData.name : (itemData.account_name || itemData.name || ''),
        type: isBp ? 'businesspartner' : 'gl_account',
        partner_id: isBp ? itemData.id : null,
        partner_type: isBp ? itemData.partner_type : null,
        debit: 0,
        credit: 0,
        branch_id: null,
        gross_value: 0,
        bas_amount: 0,
        cost_center_id: null
      };
    };

    const firstItem = validNewItems[0];
    if (this.model.items[startIndex]) {
      this.model.items[startIndex] = createRow(firstItem);
    } else {
      this.model.items.push(createRow(firstItem));
    }

    const remainingRows = validNewItems.slice(1).map(item => createRow(item));
    if (remainingRows.length > 0) {
      this.model.items.splice(startIndex + 1, 0, ...remainingRows);
    }

    // Ensure trailing blank row if all items have accounts
    this.addInput(null);
  }

  onDebitMultiPaste(data: SapMultiPasteData): void {
    if (!data || !data.items || data.items.length === 0) return;

    const rawValues = data.items;
    const startIndex = data.startIndex;
    let updatedCount = 0;

    rawValues.forEach((valText: string, offset: number) => {
      const rowIndex = startIndex + offset;
      const cleanText = (valText || '').toString().trim().replace(/,/g, '');
      if (!cleanText && cleanText !== '0') return;

      const numVal = parseFloat(cleanText);
      if (!isNaN(numVal) && this.model.items[rowIndex]) {
        this.model.items[rowIndex] = {
          ...this.model.items[rowIndex],
          debit: numVal
        };
        updatedCount++;
      }
    });

    this.model.items = [...this.model.items];
    const total_debit = this.model.items.reduce((sum: number, item: any) => {
      const debitTotal = parseFloat(item.debit) || 0;
      return sum + debitTotal;
    }, 0);
    this.model.total_debit = this.round2(total_debit);
    this.checkRemaining();
    this.cdr.detectChanges();

    if (updatedCount > 0) {
      this.toastr.success(`${updatedCount} debit value(s) updated successfully!`);
    }
  }

  onCreditMultiPaste(data: SapMultiPasteData): void {
    if (!data || !data.items || data.items.length === 0) return;

    const rawValues = data.items;
    const startIndex = data.startIndex;
    let updatedCount = 0;

    rawValues.forEach((valText: string, offset: number) => {
      const rowIndex = startIndex + offset;
      const cleanText = (valText || '').toString().trim().replace(/,/g, '');
      if (!cleanText && cleanText !== '0') return;

      const numVal = parseFloat(cleanText);
      if (!isNaN(numVal) && this.model.items[rowIndex]) {
        this.model.items[rowIndex] = {
          ...this.model.items[rowIndex],
          credit: numVal
        };
        updatedCount++;
      }
    });

    this.model.items = [...this.model.items];
    const total_credit = this.model.items.reduce((sum: number, item: any) => {
      const creditTotal = parseFloat(item.credit) || 0;
      return sum + creditTotal;
    }, 0);
    this.model.total_credit = this.round2(total_credit);
    this.checkRemaining();
    this.cdr.detectChanges();

    if (updatedCount > 0) {
      this.toastr.success(`${updatedCount} credit value(s) updated successfully!`);
    }
  }
}
