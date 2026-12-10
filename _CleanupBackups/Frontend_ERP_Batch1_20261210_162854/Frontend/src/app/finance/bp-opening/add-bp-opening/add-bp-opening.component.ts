import { ChangeDetectorRef, Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, NgForm } from '@angular/forms';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { ActivatedRoute, Router } from '@angular/router';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { ModalService } from 'src/app/_services/modal.service';
import { v4 as uuidv4 } from 'uuid';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { SapMultiPasteData } from 'src/app/_directive/sap-multi-paste.directive';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Component({
  selector: 'app-add-bp-opening',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-bp-opening.component.html',
  styleUrls: ['./add-bp-opening.component.scss']
})
export class AddBpOpeningComponent implements OnInit {
  
  model: any = {
    posting_date: '',
    document_date: '',
    document_no: '',
    opening_balance_account: '',    
  opening_balance_account_id: null, 
  opening_balance_acc_name: '',
   bp_type: '',
    ref_no1: '',
    ref_no2: '',
    remarks: '',
    items: []
  };
  
  searchIconActive: boolean;
  loading = false;
  btnName: any = "Ok";
  @Input() modelType: any = 'Card';
  @Output() selectedBpOpening: EventEmitter<any> = new EventEmitter<any>();
  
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
  
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @Input() state: any;
  sales_emp_list: any[] = [];
  company_list: any[] = [];
  enable_branch: boolean = true;
  minDate: string = new Date().toISOString().split('T')[0];
  userbranch_list: any;
  bpList: any[] = [];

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
    this.getDropdownData(); 
    this.route.params.subscribe(params => {
      if (Object.keys(params).length === 0) {
        this.id = '';
      } else {
        this.id = params['id'] || '';
      }
      this.formChanged = false;
      
      if (this.id == "") {
        this.btnName = "Save";
        this.getNextDocumentNo();
        let current_date = this.current_date.toISOString().slice(0, 10);
        this.model.posting_date = current_date;
        this.model.document_date = current_date;
        
        // Initialize with one empty item row
        this.model.items = [this.createEmptyItem()];
      } else {
        this.editMode = true;
        this.btnName = "Update";
        this.getItemData(this.id);
      }
    });
  }

  getDropdownData() {
  this.apiService.get('common/getDropdownData')
    .subscribe(data => {
      var dataList = data.data;
      this.sales_emp_list = dataList?.sales_emp_list || [];
      this.company_list = dataList?.branchshowroom_list || [];
      this.userbranch_list = dataList?.userbranch_list || [];
    });
}

  createEmptyItem(): any {
    return {
      id: '',
      unique_id: uuidv4(),
      bp_id: '',
      bp_code: '',
      bp_name: '',
      opening_balance: 0,
      invoice_no: '',
      invoice_date: this.model.document_date || this.current_date.toISOString().slice(0, 10),
      due_date: this.model.document_date || this.current_date.toISOString().slice(0, 10),
      sales_emp_id: null,
      sales_emp_name: '',
      branch_id: null,
      branch_name: '',
      accounts_receivable_id: null,
      accounts_receivable_no: '',
      accounts_receivable_name: '',
      accounts_downpayment_id: null,
      accounts_downpayment_no: '',
      accounts_downpayment_name: '',
      missing_ar: false,
      missing_dpc: false
    };
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  getNextDocumentNo() {
    this.apiService.get('bp-opening/getNextDocumentNo')
      .subscribe(
        data => {
          this.model.document_no = typeof data.data === 'number' ? data.data.toString() : data.data;
          this.model.ref_no1 = "BP-OP-" + data.data;
        }
      );
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    
    if (type == "business_partner") {
  
      if (!this.model.bp_type) {
        this.alertService.showAlert("BP Type Required", "Please select BP Type (Customer or Supplier) before adding business partners.");
        return;
      }
      
      
      let partnerType = "All";
      if (this.model.bp_type === "Customer") {
        partnerType = "Customer";
      } else if (this.model.bp_type === "Supplier") {
        partnerType = "supplier_vendor";
      }
      
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = partnerType;
      modalRef.componentInstance.method = 'multipleSelect';
      
      modalRef.componentInstance.selectedWarehouse.subscribe((selectedPartners: any[]) => {
        console.log('Selected partners:', selectedPartners);

        let close_flg = 0;
        let allPartnersAdded = true;
        const missingAccountPartners: string[] = [];

        selectedPartners.forEach((partner) => {
          // Check if partner already exists in the list
          const partnerExists = this.model.items.some(existingItem =>
            existingItem.bp_id === partner.id || existingItem.bp_code === partner.code
          );

          if (!partnerExists) {
            const missingAr = !partner.accounts_receivable_id;
            const missingDpc = !partner.accounts_downpayment_id;

            const newItem = {
              id: '',
              unique_id: uuidv4(),
              bp_id: partner.id,
              bp_code: partner.code,
              bp_name: partner.name,
              opening_balance: 0,
              invoice_no: '',
              invoice_date: this.model.document_date || this.current_date.toISOString().slice(0, 10),
              due_date: this.model.document_date || this.current_date.toISOString().slice(0, 10),
              supplier_ref: '',
              remarks: '',
              accounts_receivable_id: partner.accounts_receivable_id || null,
              accounts_receivable_no: partner.accounts_receivable_no || '',
              accounts_receivable_name: partner.accounts_receivable_name || '',
              accounts_downpayment_id: partner.accounts_downpayment_id || null,
              accounts_downpayment_no: partner.accounts_downpayment_no || '',
              accounts_downpayment_name: partner.accounts_downpayment_name || '',
              missing_ar: missingAr,
              missing_dpc: missingDpc
            };

            if (missingAr || missingDpc) {
              missingAccountPartners.push(partner.name);
            }

            // Remove the empty row if it's the last row and empty
            const lastItem = this.model.items[this.model.items.length - 1];
            if (this.model.items.length === 1 && !lastItem.bp_code && !lastItem.bp_name) {
              this.model.items = [];
            } else if (this.model.items.length > 0 && !lastItem.bp_code && !lastItem.bp_name) {
              this.model.items.pop();
            }

            this.model.items.push(newItem);
            close_flg = 1;
          } else {
            this.toastr.warning(`Business Partner ${partner.code} - ${partner.name} already exists`, 'Duplicate');
            allPartnersAdded = false;
          }
        });

        if (missingAccountPartners.length > 0) {
          this.alertService.showAlert(
            "Accounts Receivable / Down Payment Clearing Account Missing",
            `The following Business Partner(s) do not have Accounts Receivable or Down Payment Clearing Account set: ${missingAccountPartners.join(', ')}. Please select the account(s) in the grid before saving.`,
            "warning"
          );
        }

        if (close_flg === 1 && allPartnersAdded) {
          // Add a new empty row after successful additions
          this.addEmptyRow();
        }

        modalRef.close();
      });
    }

    else if (type == "opening_balance_account") {
      const modalRef = this.mService.open(FindcaComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((account: any) => {
        console.log('Selected account:', account);

        this.model.opening_balance_account = account.account_no;
        this.model.opening_balance_account_id = account.id;
        this.model.opening_balance_acc_name = account.account_name;

        modalRef.close();
      });
    } else if (type == "accounts_receivable") {
      const modalRef = this.mService.open(FindcaComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((account: any) => {
        if (index !== '' && this.model.items[index]) {
          this.model.items[index].accounts_receivable_id = account.id;
          this.model.items[index].accounts_receivable_no = account.account_no;
          this.model.items[index].accounts_receivable_name = account.account_name;
          this.model.items[index].missing_ar = false;
          this.model.items[index]._ar_updated = true;
        }
        modalRef.close();
      });
    } else if (type == "down_payment_clearing_account") {
      const modalRef = this.mService.open(FindcaComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((account: any) => {
        if (index !== '' && this.model.items[index]) {
          this.model.items[index].accounts_downpayment_id = account.id;
          this.model.items[index].accounts_downpayment_no = account.account_no;
          this.model.items[index].accounts_downpayment_name = account.account_name;
          this.model.items[index].missing_dpc = false;
          this.model.items[index]._dpc_updated = true;
        }
        modalRef.close();
      });
    } else if (type == "sales_emp") {
    modalOptions = { keyboard: false, size: 'xl' };
    const modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      if (item && item.id) {
     
        if (index !== '' && this.model.items[index]) {
          this.model.items[index].sales_emp_id = item.id;
          this.model.items[index].sales_emp_name = item.name;
        }
      }
      modalRef.close();
    });
  }
  }

  addEmptyRow() {
    // Check if the last row already has content, then add a new empty row
    const lastItem = this.model.items[this.model.items.length - 1];
    if (lastItem && lastItem.bp_code) {
      this.model.items.push(this.createEmptyItem());
    }
  }

  closeModal() {
    this.activeModal.close();
  }

  getItemData(item_id: any) {
    this.apiService.get('bp-opening/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          if (!this.model.items || this.model.items.length === 0) {
            this.model.items = [this.createEmptyItem()];
          }
        }
      );
  }

  back() {
    this.tabService.back('finance/bp-opening', this.tabId);
  }

  addInput(item: any, index: number) {
    // Check if the current row has a BP code
    const currentItem = this.model.items[index];
    if (currentItem && currentItem.bp_code) {
      // Check if the next row is empty or doesn't exist
      const nextItem = this.model.items[index + 1];
      if (!nextItem || !nextItem.bp_code) {
        this.model.items.splice(index + 1, 0, this.createEmptyItem());
      }
    }
  }

onInputChange(event: any, index: number, field: string) {
  let val = event.target.value;
  this.model.items[index][field] = val;
  
  // Auto-add new row when current row's BP code is filled
  if (field === 'bp_code' && val && val.trim() !== '') {
    this.addInput(null, index);
  }
}

  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();  
      this.openAddModal(modelType, index);
    }
  }

  send() { 
    this.ngForm.onSubmit(undefined); 
  }

  saveFormsubmit(f: NgForm) {

    // Validate Opening Balance Account 
    if (!this.model.opening_balance_account || this.model.opening_balance_account.trim() === '') {
      this.alertService.showAlert("Required Field", "Opening Balance Account is required.");
      return;
    }
    // Validate required fields
    if (!this.model.posting_date || !this.model.document_date || !this.model.document_no) {
      this.alertService.showAlert("Required Fields", "Please fill in Posting Date, Document Date and Document No.");
      return;
    }

    // // Filter out empty rows and validate items
    // const validItems = this.model.items.filter(item => 
    //   item.bp_code && item.bp_code.trim() !== '' && item.opening_balance !== 0
    // );

    const validItems = this.model.items.filter(item =>
      item.bp_code && item.bp_code.trim() !== ''
    );

    if (validItems.length === 0) {
      this.alertService.showAlert("Items", "Please add at least one valid Business Partner with Opening Balance.");
      return;
    }

    // Validate Accounts Receivable / Down Payment Clearing Account for BPs that need them
    const stillMissing = validItems.filter((item: any) =>
      (item.missing_ar && !item.accounts_receivable_id) ||
      (item.missing_dpc && !item.accounts_downpayment_id)
    );
    if (stillMissing.length > 0) {
      const names = stillMissing.map((item: any) => item.bp_name || item.bp_code).join(', ');
      this.alertService.showAlert(
        "Required Field",
        `Please select Accounts Receivable / Down Payment Clearing Account for: ${names}`
      );
      return;
    }

    // Persist any newly-selected accounts back to the Business Partner master, then save
    this.updateBpAccounts(validItems, () => {
      // Clean up items - remove empty rows and temporary fields
      let dataModel = { ...this.model };
      dataModel.items = validItems.map((item: any) => {
        const { unique_id, missing_ar, missing_dpc, _ar_updated, _dpc_updated, ...cleanItem } = item;
        return cleanItem;
      });

      console.log("dataModel:", dataModel);

      if (this.editMode) {
        this.updateItem(dataModel);
      } else {
        this.saveItem(dataModel);
      }
    });
  }

  private updateBpAccounts(items: any[], onComplete: () => void): void {
    const itemsToUpdate = items.filter((item: any) => item.bp_id && (item._ar_updated || item._dpc_updated));

    if (itemsToUpdate.length === 0) {
      onComplete();
      return;
    }

    let remaining = itemsToUpdate.length;

    itemsToUpdate.forEach((item: any) => {
      const payload: any = { id: item.bp_id };
      if (item._ar_updated) {
        payload.accounts_receivable_id = item.accounts_receivable_id;
      }
      if (item._dpc_updated) {
        payload.accounts_downpayment_id = item.accounts_downpayment_id;
      }

      this.apiService.post('businesspartner/update/' + item.bp_id, payload).subscribe({
        next: (data: any) => {
          if (data.status !== 'success') {
            this.toastr.error(`Failed to update accounts for ${item.bp_name}`, 'Error');
          }
          remaining--;
          if (remaining === 0) onComplete();
        },
        error: () => {
          this.toastr.error(`Failed to update accounts for ${item.bp_name}`, 'Error');
          remaining--;
          if (remaining === 0) onComplete();
        }
      });
    });
  }

  saveItem(model: any) {
    this.loading = true;
    this.apiService.post('bp-opening/add', model)
      .subscribe(
        data => {
          this.loading = false;
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            if (this.modelType == "Card")
              this.back();
            else {
              this.selectedBpOpening.emit('');
              this.activeModal.close();
            }
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error => {
          this.loading = false;
          this.toastr.error('Error saving data', 'Error');
        }
      );
  }

  updateItem(model: any) {
    let itemId = model.id;
    this.loading = true;
    this.apiService.post('bp-opening/update/' + itemId, model)
      .subscribe(
        data => {
          this.loading = false;
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error => {
          this.loading = false;
          this.toastr.error('Error updating data', 'Error');
        }
      );
  }

  private normalize(val: any): string {
    return (val || '').toString().trim().toLowerCase();
  }

  onBpMultiPaste(data: SapMultiPasteData) {
    if (!data || !data.items || data.items.length === 0) return;

    if (!this.bpList || this.bpList.length === 0) {
      const partnerType = this.model.bp_type === 'Customer' ? 'Customer' : (this.model.bp_type === 'Supplier' ? 'supplier_vendor' : 'All');
      this.apiService.get(`businesspartner/searchByPartnertypePaged/${partnerType}?search=&page=1&page_size=100000`).subscribe(
        res => {
          this.bpList = res?.data || [];
          this.processBpPaste(data);
        },
        err => {
          this.apiService.get('businesspartner').subscribe(res => {
            this.bpList = res?.data || [];
            this.processBpPaste(data);
          });
        }
      );
    } else {
      this.processBpPaste(data);
    }
  }

  private processBpPaste(data: SapMultiPasteData) {
    const rawCodes = data.items;
    const startIndex = data.startIndex;

    const existingCodes = new Set<string>();
    (this.model.items || []).forEach((row: any, idx: number) => {
      if (idx !== startIndex) {
        if (row.bp_code) existingCodes.add(this.normalize(row.bp_code));
      }
    });

    const validNewBps: any[] = [];
    const skippedDuplicates: string[] = [];
    const notFoundCodes: string[] = [];
    const seenInPaste = new Set<string>();

    for (const code of rawCodes) {
      const normCode = this.normalize(code);
      if (!normCode) continue;

      if (existingCodes.has(normCode) || seenInPaste.has(normCode)) {
        skippedDuplicates.push(code);
        continue;
      }

      const found = this.bpList.find((bp: any) =>
        this.normalize(bp.code) === normCode || this.normalize(bp.name) === normCode
      );

      if (!found) {
        notFoundCodes.push(code);
        continue;
      }

      seenInPaste.add(normCode);
      validNewBps.push(found);
    }

    if (skippedDuplicates.length > 0) {
      this.toastr.error(`Duplicate business partners skipped: ${skippedDuplicates.join(', ')}`, 'Validation Error');
    }
    if (notFoundCodes.length > 0) {
      this.toastr.warning(`Business partners not found: ${notFoundCodes.join(', ')}`, 'Warning');
    }

    if (validNewBps.length === 0) return;

    const detailRequests = validNewBps.map(bp =>
      this.apiService.get(`businesspartner/${bp.id}`).pipe(
        catchError(() => of({ status: 'error', data: bp }))
      )
    );

    forkJoin(detailRequests).subscribe((responses: any[]) => {
      const fullPartners = responses.map((res, idx) => {
        if (res && res.status === 'success' && res.data) {
          return res.data;
        }
        return validNewBps[idx];
      });

      const missingAccountPartners: string[] = [];
      const createRow = (partner: any) => {
        const missingAr = !partner.accounts_receivable_id;
        const missingDpc = !partner.accounts_downpayment_id;

        if (missingAr || missingDpc) {
          missingAccountPartners.push(partner.name || partner.code);
        }

        return {
          id: '',
          unique_id: uuidv4(),
          bp_id: partner.id,
          bp_code: partner.code,
          bp_name: partner.name,
          opening_balance: 0,
          invoice_no: '',
          invoice_date: this.model.document_date || this.current_date.toISOString().slice(0, 10),
          due_date: this.model.document_date || this.current_date.toISOString().slice(0, 10),
          sales_emp_id: null,
          sales_emp_name: '',
          branch_id: null,
          branch_name: '',
          accounts_receivable_id: partner.accounts_receivable_id || null,
          accounts_receivable_no: partner.accounts_receivable_no || '',
          accounts_receivable_name: partner.accounts_receivable_name || '',
          accounts_downpayment_id: partner.accounts_downpayment_id || null,
          accounts_downpayment_no: partner.accounts_downpayment_no || '',
          accounts_downpayment_name: partner.accounts_downpayment_name || '',
          missing_ar: missingAr,
          missing_dpc: missingDpc
        };
      };

      const firstPartner = fullPartners[0];
      if (this.model.items[startIndex]) {
        this.model.items[startIndex] = createRow(firstPartner);
      } else {
        this.model.items.push(createRow(firstPartner));
      }

      const remainingRows = fullPartners.slice(1).map(p => createRow(p));
      if (remainingRows.length > 0) {
        this.model.items.splice(startIndex + 1, 0, ...remainingRows);
      }

      if (missingAccountPartners.length > 0) {
        this.alertService.showAlert(
          "Accounts Receivable / Down Payment Clearing Account Missing",
          `The following Business Partner(s) do not have Accounts Receivable or Down Payment Clearing Account set: ${missingAccountPartners.join(', ')}. Please select the account(s) in the grid before saving.`,
          "warning"
        );
      }

      this.addEmptyRow();
    });
  }

  onSalesEmpMultiPaste(data: SapMultiPasteData): void {
    if (!data || !data.items || data.items.length === 0) return;

    if (!this.sales_emp_list || this.sales_emp_list.length === 0) {
      this.apiService.get('common/getDropdownData').subscribe({
        next: (res: any) => {
          this.sales_emp_list = res?.data?.sales_emp_list || [];
          this.processSalesEmpPaste(data);
        },
        error: () => {
          this.processSalesEmpPaste(data);
        }
      });
    } else {
      this.processSalesEmpPaste(data);
    }
  }

  private processSalesEmpPaste(data: SapMultiPasteData): void {
    const rawEmpCodes = data.items;
    const startIndex = data.startIndex;
    const notFoundEmp: string[] = [];
    let updatedCount = 0;

    rawEmpCodes.forEach((empText: string, offset: number) => {
      const rowIndex = startIndex + offset;
      const cleanText = (empText || '').toString().trim();
      if (!cleanText) return;

      const normText = this.normalize(cleanText);

      // Match against sales_emp_list by name, emp_no, code, id, first_name, last_name, or "first_name last_name"
      const matched = (this.sales_emp_list || []).find((emp: any) => {
        const name = this.normalize(emp.name || '');
        const empNo = this.normalize(emp.emp_no || emp.code || '');
        const firstName = this.normalize(emp.first_name || '');
        const lastName = this.normalize(emp.last_name || '');
        const fullName = `${firstName} ${lastName}`.trim().toLowerCase();
        const idStr = (emp.id || '').toString();

        return (name && normText === name) ||
               (empNo && normText === empNo) ||
               (fullName && normText === fullName) ||
               (firstName && normText === firstName) ||
               (lastName && normText === lastName) ||
               (idStr && normText === idStr) ||
               (name && (normText.includes(name) || name.includes(normText))) ||
               (fullName && (normText.includes(fullName) || fullName.includes(normText)));
      });

      if (matched) {
        if (this.model.items[rowIndex]) {
          const empName = matched.name || `${matched.first_name || ''} ${matched.last_name || ''}`.trim() || (matched.first_name || matched.last_name || '');
          this.model.items[rowIndex] = {
            ...this.model.items[rowIndex],
            sales_emp_id: matched.id,
            sales_emp_name: empName
          };
          updatedCount++;
        }
      } else {
        // Skip unmatched employee completely so row is not assigned invalid text
        notFoundEmp.push(cleanText);
      }
    });

    this.model.items = [...this.model.items];
    this.cdr.detectChanges();

    if (updatedCount > 0) {
      this.toastr.success(`${updatedCount} sales employee(s) updated successfully!`);
    }
    if (notFoundEmp.length > 0) {
      this.toastr.warning(`Unmatched sales employee(s) skipped: ${notFoundEmp.join(', ')}`, 'Warning');
    }
  }

  onOpeningBalanceMultiPaste(data: SapMultiPasteData): void {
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
          opening_balance: numVal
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