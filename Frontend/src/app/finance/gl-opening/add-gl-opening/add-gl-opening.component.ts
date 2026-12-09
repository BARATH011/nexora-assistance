import { ChangeDetectorRef, Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, NgForm, NgModel } from '@angular/forms';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { ActivatedRoute, Router } from '@angular/router';
import { SharedModule } from 'src/app/theme/shared/shared.module';


import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { SalesempComponent } from 'src/app/masters/salesemp/salesemp.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { ModalService } from 'src/app/_services/modal.service';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { SapMultiPasteData } from 'src/app/_directive/sap-multi-paste.directive';

@Component({
  selector: 'app-add-gl-opening',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-gl-opening.component.html',
  styleUrls: ['./add-gl-opening.component.scss']
})
export class AddGlOpeningComponent implements OnInit {
  glOpeningForm: FormGroup;
  model: any = {
    opening_balance_account: '',
    opening_balance_offset: '',
    opening_balance_acc_name: '',
    date: '',
    ref1: '',
    ref2: '',
    remarks: 'G/L Accounts Opening Balance',
    items: [{
      due_date: '',
      code: '',
      name: '',
      balance_lc: 0,
      ob_lc: 0,
      remarks: ''
    }]
  };

  searchIconActive: boolean;
  loading = false;
  btnName: any = "Ok";
  @Input() modelType: any = 'Card';
  @Output() selectedGlOpening: EventEmitter<any> = new EventEmitter<any>();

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

  // Dropdown data
  accountList: any[] = [];
  glAccountList: any[] = [];

  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @Input() state: any;
  minDate: string = new Date().toISOString().split('T')[0];

  constructor(
    private fb: FormBuilder,
    private mService: NgbModal,
    private apiService: ApiService,
    private modalService: ModalService,
    public activeModal: NgbActiveModal,
    private toastr: ToastrService,
    private router: Router,
    private route: ActivatedRoute,
    private tabService: TabService,
    private alertService: AlertService,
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
      this.loadGlAccounts();

      if (this.id == "") {
        this.btnName = "Save";
        let current_date = this.current_date.toISOString().slice(0, 10);
        this.model.date = current_date;
        this.getNextDocumentNo();
        // Set default due date for items
        this.model.items[0].due_date = current_date;
      } else {
        this.editMode = true;
        this.btnName = "Update";
        this.getItemData(this.id);
      }
    });
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  getNextDocumentNo() {
    this.apiService.get('gl-opening/getNextDocumentNo')
      .subscribe(
        data => {
          // this.model.document_no = data.data;
          this.model.document_no = typeof data.data === 'number' ? data.data.toString() : data.data;
          this.model.reference = "INV-COUNT-" + data.data;
        }
      );
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "customer") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "Customer";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.customer = item;
        this.model.customer_id = item.id;
        this.model.name = item.name;
        this.model.payment_term_id = item.payment_terms_id;
        this.model.currency_id = item.currency_id;

        modalRef.close();
      });
    }

    else if (type == "owner") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.owner = item;
        this.model.owner_id = item.id;
        // this.model.owner.name = item.last_name+' '+item.first_name;
        modalRef.close();
      });
    }




    else if (type == "sales_emp") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'xl'
      };
      modalRef = this.mService.open(SalesempComponent, modalOptions);
    }
    else if (type == "items") {
      this.modalService.selectMultipleItems(this, 2);
      // modalOptions = {
      //   // backdrop: 'static',
      //   keyboard: false,
      //   size: 'lg'
      // };
      // modalRef = this.mService.open(FinditemComponent, modalOptions);
      // modalRef.componentInstance.item_listed = 2; //sales item
      // modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      //   // Check if warehouse with the same id already exists in selected_whse
      //   //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
      //   this.model.items[index].item_no = item.item_no;
      //   this.model.items[index].item_id = item.id;
      //   this.model.items[index].quantity = 1;
      //   this.model.items[index].unit_price = item.unit_price;
      //   this.model.items[index].uom_code = item.uom_group_id;
      //   this.model.items[index].tax_code = item.p_tax_group_id;
      //   this.model.items[index].discount = 0.00;
      //   this.model.items[index].item_no = item.item_no;
      //   this.model.items[index].total = this.calculateTotal(this.model.items[index]);

      //   this.updateGrandTotal();

      //   this.addInput('');

      //   modalRef.close();
      // });
    }


    

    else if (type == "gl_account") {
      modalOptions = {
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindcaComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {

        this.model.items[index].code = item.account_no;
        this.model.items[index].gl_account_id = item.id;
        this.model.items[index].name = item.account_name;

        // add a new row only when the selection was made on the last row
        if (index === this.model.items.length - 1) {
          this.addInput(this.model.items[index]);
        }

        modalRef.close();
      });
    }

    else if (type == "opening_balance_account") {
      modalOptions = {
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindcaComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('✅ Modal returned item:', item);
        this.model.opening_balance_account = item.account_no;
        this.model.opening_balance_account_id = item.id;
        this.model.opening_balance_offset = item.account_name;

        modalRef.close();
      });
    }

    //  modalRef.componentInstance.modalRef = modalRef;
  }

  closeModal() {
    this.activeModal.close();
  }

  getItemData(item_id: any) {
    this.apiService.get('gl-opening/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
        }
      );
  }

  back() {
    this.tabService.back('finance/gl-opening', this.tabId);
  }

  addInput(item: any) {
    const allItemsHaveCodes = this.model.items.every(item => item.code != '');
    if (allItemsHaveCodes) {
      this.model.items.push({
        due_date: this.model.date || this.current_date.toISOString().slice(0, 10),
        code: '',
        name: '',
        balance_lc: 0,
        ob_lc: 0,
        remarks: ''
      });
    }
  }

  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value;
    this.model.items[index][field] = val;

    // If code changes, try to find the account name
    if (field === "code") {
      this.findAccountName(val, index);
    }
  }

  findAccountName(code: string, index: number) {
    if (code && this.glAccountList.length > 0) {
      const account = this.glAccountList.find(acc => acc.code === code);
      if (account) {
        this.model.items[index].name = account.name;
      }
    }
  }

  send() { this.ngForm.onSubmit(undefined); }

  saveFormsubmit(f: NgForm) {
    // Validate required fields
    if (!this.model.opening_balance_account || !this.model.date) {
      this.alertService.showAlert("Required Fields", "Please fill in Opening Balance Account and Date.");
      return;
    }

    // Validate items
    const validItems = this.model.items.filter(item =>
      item.code && item.ob_lc !== 0
    );

    if (validItems.length === 0) {
      this.alertService.showAlert("Items", "Please add at least one valid G/L account with Opening Balance.");
      return;
    }

    let dataModel = { ...this.model, items: validItems };
    console.log("dataModel:", dataModel);

    if (this.editMode) {
      this.updateItem(dataModel);
    } else {
      this.saveItem(dataModel);
    }
  }

  saveItem(model: any) {
    this.apiService.post('gl-opening/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            if (this.modelType == "Card")
              this.back();
            else {
              this.selectedGlOpening.emit('');
              this.activeModal.close();
            }
          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }

  updateItem(model: any) {
    let itemId = model.id;
    this.apiService.post('gl-opening/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          var dataList = data.data;
          this.accountList = dataList?.account_list || [];
          this.glAccountList = dataList?.gl_account_list || [];
        });
  }

  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;

    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType, index);
    }
  }

  loadGlAccounts() {
    this.apiService.get('caccount/getAllActive').subscribe(res => {
      this.glAccountList = res?.data || [];
    });
  }

  private normalize(val: any): string {
    return (val || '').toString().trim().toLowerCase();
  }

  onAccountsMultiPaste(data: SapMultiPasteData) {
    if (!data || !data.items || data.items.length === 0) return;

    if (!this.glAccountList || this.glAccountList.length === 0) {
      this.apiService.get('caccount/getAllActive').subscribe(res => {
        this.glAccountList = res?.data || [];
        this.processAccountsPaste(data);
      });
    } else {
      this.processAccountsPaste(data);
    }
  }

  private processAccountsPaste(data: SapMultiPasteData) {
    const rawCodes = data.items;
    const startIndex = data.startIndex;

    // Existing accounts in table (excluding target paste row)
    const existingAccounts = new Set<string>();
    (this.model.items || []).forEach((row: any, idx: number) => {
      if (idx !== startIndex) {
        if (row.code) existingAccounts.add(this.normalize(row.code));
      }
    });

    const validNewAccounts: any[] = [];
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

      // Find in glAccountList by account_no or code
      const found = this.glAccountList.find((acc: any) => 
        this.normalize(acc.account_no) === normCode || this.normalize(acc.code) === normCode
      );

      if (!found) {
        notFoundCodes.push(code);
        continue;
      }

      seenInPaste.add(normCode);
      validNewAccounts.push(found);
    }

    if (skippedDuplicates.length > 0) {
      this.toastr.error(`Duplicate accounts skipped: ${skippedDuplicates.join(', ')}`, 'Validation Error');
    }
    if (notFoundCodes.length > 0) {
      this.toastr.warning(`Accounts not found: ${notFoundCodes.join(', ')}`, 'Warning');
    }

    if (validNewAccounts.length === 0) return;

    const currentDate = this.model.date || this.current_date.toISOString().slice(0, 10);

    const createRow = (acc: any) => ({
      due_date: currentDate,
      code: acc.account_no || acc.code || '',
      gl_account_id: acc.id,
      name: acc.account_name || acc.name || '',
      balance_lc: acc.account_balance || 0,
      ob_lc: 0,
      remarks: ''
    });

    // Populate first account at startIndex
    const firstAcc = validNewAccounts[0];
    if (this.model.items[startIndex]) {
      this.model.items[startIndex] = createRow(firstAcc);
    } else {
      this.model.items.push(createRow(firstAcc));
    }

    // Insert remaining accounts right after startIndex
    const remainingRows = validNewAccounts.slice(1).map(acc => createRow(acc));
    if (remainingRows.length > 0) {
      this.model.items.splice(startIndex + 1, 0, ...remainingRows);
    }

    // Ensure trailing blank row exists if all items have codes
    this.addInput(null);
  }

  // Handle account selection from modal
  onAccountSelected(account: any, type: string, index?: number) {
    if (type === 'opening_balance') {
      this.model.opening_balance_account = account.code;
      this.model.opening_balance_offset = account.name;
    } else if (type === 'gl_account' && index !== undefined) {
      this.model.items[index].code = account.code;
      this.model.items[index].name = account.name;
      this.addInput(this.model.items[index]);
    }
  }

  onObLcMultiPaste(data: SapMultiPasteData): void {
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
          ob_lc: numVal
        };
        updatedCount++;
      }
    });

    this.model.items = [...this.model.items];
    this.cdr.detectChanges();

    if (updatedCount > 0) {
      this.toastr.success(`${updatedCount} opening balance value(s) updated successfully!`);
    }
  }
}