import { Component, ElementRef, ViewChild, Input, SimpleChanges, Output, EventEmitter, ChangeDetectorRef } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { forkJoin, of, Subscription } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { AlertService } from 'src/app/_services/alert.service';
import { ApiService } from 'src/app/_services/api.service';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { TabService } from 'src/app/_services/tab.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { SapMultiPasteData } from 'src/app/_directive/sap-multi-paste.directive';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { FindbppComponent } from 'src/app/masters/bpproject/findbpp/findbpp.component';
import { AddpartnerComponent } from 'src/app/masters/businesspartner/addpartner/addpartner.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FindCostProfitCenterComponent } from 'src/app/masters/cost-profit-centers/find-cost-profit-center/find-cost-profit-center.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { PaymentMeansComponent } from 'src/app/masters/payment-means/payment-means.component';
import { SalesempComponent } from 'src/app/masters/salesemp/salesemp.component';
import { WarehousesComponent } from 'src/app/masters/warehouses/warehouses.component';
import { ViewinvoiceComponent } from 'src/app/purchase/ap-invoice/viewinvoice/viewinvoice.component';
import { AddserviceinvoiceComponent } from 'src/app/service/service-invoice/add-service-invoice/add-service-invoice.component';
import { AddSpareInvoiceComponent } from 'src/app/service/spare-invoice/add-spare-invoice/add-spare-invoice.component';
import { AddAmcComponent } from 'src/app/service/amc/add-amc/add-amc.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-add-incoming',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-incoming.component.html',
  styleUrl: './add-incoming.component.scss',
  providers: [NumberFormatPipe]
})
export class AddIncomingComponent {
  Math = Math;

  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;

  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back()
  };

  iconButtonConfig = [
    {
      name: 'Print',
      onclickevent: () => this.printRecord()
    },
    {
      name: 'Excel',
      onclickevent: () => this.excelRecord()
    },
    // {
    //   name: 'Word',
    //   onclickevent: () => void()
    // },
    {
      name: 'PDF',
      onclickevent: () => this.viewReport()
    },

    {
      name: 'Find',
      onclickevent: () => this.findRecord()
    },
    {
      name: 'Add New',
      onclickevent: () => this.addNewRecord()
    },
    {
      name: 'First Record',
      onclickevent: () => this.firstRecord()
    },
    {
      name: 'Previous Record',
      onclickevent: () => this.previousRecord()
    },
    {
      name: 'Next Record',
      onclickevent: () => this.nextRecord()
    },

    {
      name: 'Last Record',
      onclickevent: () => this.lastRecord()
    },
    {
      name: 'Duplicate',
      onclickevent: () => this.duplicateRecord()
    },
    {
      name: 'Back',
      onclickevent: () => this.back()
    }
  ];

  @ViewChild('f') ngForm: NgForm;
  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  isReadOnly: boolean = true;
  print_flg: boolean;
  private subscription: Subscription;
  company_list: any = [];
  enable_branch: boolean = false;
  loading = false;
  btnName: any;
  searchIconActive: boolean;
  payment_terms_list: any;
  current_date = new Date();
  id: any;
  contact_person_list: any;
  //title: string;
  model: any = {
    bp_type: '', vendor_id: '', name: '', bill_to: '', contact_person_id: '', bp_project_id: '', outgoing_no: '', posting_date: '', due_date: '', document_date: '', reference: '', transaction_no: '',
    items: [{ id: '', invocie_id: '', document_no: '' }],
    remarks: '', journal_remarks: '', payment_on_account: '', payment_amount: '', total_amount: '', applied_amount: ''
  };
  editMode: boolean;
  selectedItems: any;
  item_list: any;
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @Input() modelType: any = 'Card';
  @Output() selectedPayments: EventEmitter<any> = new EventEmitter<any>();
  is_disabled: boolean = false;
  bp_type_flg: boolean = false;
  branch_locked: boolean = false;
  sales_emp_locked: boolean = false;

  cost_heads_list: any = [];

  method_type: string = '';
  sales_emp_list: any;
  branchshowroom_list: any;
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private parentComponent: WarehousesComponent,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private mService: NgbModal,
    private warehouseService: WarehouseService,
    private alertService: AlertService,
    public activeModal: NgbActiveModal,
    private tabService: TabService,
    private contextMenuService: ContextmenuService,
    private iconButtonService: IconButtonService,
    private cdr: ChangeDetectorRef
  ) { }

  glAccountList: any[] = [];
  isLoadingGlAccounts = false;

  private normalize(val: any): string {
    return (val || '').toString().trim().toLowerCase();
  }

  private loadGlAccounts(callback?: () => void): void {
    if (this.glAccountList && this.glAccountList.length > 0) {
      if (callback) callback();
      return;
    }
    if (this.isLoadingGlAccounts) return;
    this.isLoadingGlAccounts = true;

    this.apiService.get('caccount/getAllActive').subscribe({
      next: (res: any) => {
        this.isLoadingGlAccounts = false;
        this.glAccountList = res?.data || res || [];
        if (callback) callback();
      },
      error: () => {
        this.isLoadingGlAccounts = false;
        if (callback) callback();
      }
    });
  }

  onGlAccountMultiPaste(data: SapMultiPasteData): void {
    if (!data || !data.items || data.items.length === 0) return;

    this.loadGlAccounts(() => {
      this.processGlAccountPaste(data);
    });
  }

  private processGlAccountPaste(data: SapMultiPasteData): void {
    const rawCodes = data.items;
    const startIndex = data.startIndex;
    if (!this.model?.items || startIndex < 0) return;

    const existingAccounts = new Set<string>();
    this.model.items.forEach((row: any, idx: number) => {
      if (idx !== startIndex && row.gl_account?.account_no) {
        existingAccounts.add(this.normalize(row.gl_account.account_no));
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

      const matched = (this.glAccountList || []).find((acc: any) =>
        this.normalize(acc.account_no) === normCode ||
        this.normalize(acc.account_name) === normCode ||
        this.normalize(acc.code) === normCode
      );

      if (!matched) {
        notFoundCodes.push(code);
        continue;
      }

      seenInPaste.add(normCode);
      validNewAccounts.push(matched);
    }

    if (skippedDuplicates.length > 0) {
      this.toastr.error(`Duplicate GL account(s) skipped: ${skippedDuplicates.join(', ')}`, 'Validation Error');
    }
    if (notFoundCodes.length > 0) {
      this.toastr.warning(`GL account(s) not found: ${notFoundCodes.join(', ')}`, 'Warning');
    }

    if (validNewAccounts.length === 0) return;

    let targetIdx = startIndex;
    validNewAccounts.forEach((account: any) => {
      while (targetIdx < this.model.items.length && this.model.items[targetIdx].gl_account_id && targetIdx !== startIndex) {
        targetIdx++;
      }

      if (targetIdx >= this.model.items.length) {
        this.model.items.push({
          id: '',
          gl_account_id: '',
          branch_id: '',
          description: '',
          total: '',
          cash_discount_percent: '',
          total_payment: '',
          distr_rule: '',
          remarks: ''
        });
      }

      const row = this.model.items[targetIdx];
      row.gl_account_id = account.id;
      row.gl_account = account;
      row.description = account.account_name || account.name || '';
      targetIdx++;
    });

    this.addInput('');
    this.calculateSelectedTotal();
    this.cdr.detectChanges();
  }

  onAccountBalanceDueMultiPaste(data: SapMultiPasteData): void {
    const startIndex = data.startIndex;
    const values = data.items;
    if (!this.model?.items || startIndex < 0) return;

    values.forEach((rawVal, offset) => {
      const targetIdx = startIndex + offset;
      if (targetIdx < this.model.items.length) {
        const item = this.model.items[targetIdx];
        if (!item || !item.gl_account_id) return;

        const cleanVal = String(rawVal).replace(/,/g, '').trim();
        const numVal = parseFloat(cleanVal);
        if (!isNaN(numVal) && numVal >= 0) {
          item.balance_due = numVal;
          item.total_payment = this.formatNumber(numVal);
          item.cash_discount_percent = 0;
          item.cash_discount = this.formatNumber(0);
        }
      }
    });

    this.calculateSelectedTotal();
    this.cdr.detectChanges();
  }

  onTotalPaymentMultiPaste(data: SapMultiPasteData): void {
    const startIndex = data.startIndex;
    const values = data.items;
    if (!this.model?.items || startIndex < 0) return;

    values.forEach((rawVal, offset) => {
      const targetIdx = startIndex + offset;
      if (targetIdx < this.model.items.length) {
        const item = this.model.items[targetIdx];
        if (!item || !item.document_no) return;

        const cleanVal = String(rawVal).replace(/,/g, '').trim();
        const numVal = parseFloat(cleanVal);
        if (!isNaN(numVal) && numVal >= 0) {
          const balance_due = parseFloat(item.balance_due) || 0;
          if (balance_due > 0 && numVal > balance_due) {
            item.total_payment = balance_due;
          } else {
            item.total_payment = numVal;
          }
          item.is_selected = true;
          item.cash_discount_percent = 0;
          item.cash_discount = this.formatNumber(0);
        }
      }
    });

    this.calculateSelectedTotal();
    this.cdr.detectChanges();
  }

  // ngOnInit() {
  //   this.contextMenuOptions = this.contextMenuService.getContextMenuOptions('incoming_payment');
  //   this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions('incoming_payment');
  //   this.subscription = this.iconButtonService.model$.subscribe((data) => {
  //     if (data) {
  //       this.model = data;
  //       console.log('Received model data in parent:', this.model);
  //     }
  //   });
  //   this.route.params.subscribe(params => {

  //     if (Object.keys(params).length === 0) {
  //       this.id = '';
  //     } else {
  //       this.id = params['id'] || '';
  //     }

  //     console.log("branchId:", params);
  //     if (this.id == "") {
  //       // this.title = "Add Incoming Payments";
  //       this.btnName = "Save";
  //       this.getNextItem();
  //       this.editMode = true;
  //       let posting_date = this.current_date.toISOString().slice(0, 10);
  //       this.model.posting_date = posting_date;
  //       this.model.due_date = posting_date; //this.addOneMonth(this.current_date);
  //       this.model.document_date = posting_date;
  //     }
  //     else {
  //       // this.title = "Edit Incoming Payments";
  //       this.editMode = true;
  //       this.btnName = "Update";
  //       this.getItemData(this.id);

  //     }
  //   });
  //   // this.getDropdownData();
  //   // this.warehouseService.getLocationList().subscribe(dataList => {
  //   //   this.location_list = dataList;
  //   // });
  //   // this.warehouseService.getStateList().subscribe(dataList => {
  //   //   this.state_list = dataList;
  //   // });
  //   // this.warehouseService.getSalesempList().subscribe(dataList => {
  //   //   this.sales_emp_list = dataList;
  //   // });
  //   // this.warehouseService.getPaymenttermList().subscribe(dataList => {
  //   //   console.log("Payment term:", dataList );
  //   //   this.payment_terms_list = dataList;
  //   // });


  // }

  ngOnInit() {

    this.initializeSubscription();
    //this.initializeRouteParams();
    this.tabService.changeFormMenuType(this);
    this.getDropdownData();
    this.fetchAdditionalData();
    if (this.modelType == "Model") {
      if (this.itemId != 0) this.setupEditMode(this.itemId)
      else this.setupAddMode();
    }
  }


  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] || changes['itemId'] == undefined) {
      //this.handleItemIdChange()
      if (this.itemId != 0) this.setupEditMode(this.itemId)
    }

  }

  initializeSubscription() {

    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        if (this.model.sales_emp_id && !this.model.sales_emp) {
          this.model.sales_emp = { id: this.model.sales_emp_id, name: this.model.sales_emp_name };
        }
        //this.is_disabled = this.model.status !== "Open";

        this.initializeContextMenus();
        this.is_disabled = this.model.id;
      }
    });

  }

  initializeRouteParams() {
    this.route.params.subscribe((params) => {
      this.itemId = params['id'] || '';
      this.itemId ? this.setupEditMode(this.itemId) : this.setupAddMode();
    });
  }


  handleItemIdChange() {
    this.itemId != 0 ? this.setupEditMode(this.itemId) : this.setupAddMode();
  }


  setupAddMode() {
    //this.title = "Add Goods Receipt PO";
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;
    this.is_disabled = false;
    this.model = {
      id: '',
      location_id: 1,
      status: 'Open',
      purchase_type: 'Project',
      project_name: '',
      total_amount: 0,
      applied_amount: 0,
      open_balance: 0,
      //sales_emp_id: this.login_user.id,
      // buyer: this.login_user || { last_name: '', first_name: '' },
      owner: { last_name: '', first_name: '' },
      items: [{
        id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
        discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', base_type: ''
      }],
      //branch_id: this.default_branch_id,
    };
    let receipt_date = this.current_date.toISOString().slice(0, 10);
    this.model.document_date = receipt_date;
    this.model.due_date = receipt_date;
    this.model.posting_date = receipt_date;
    //this.model.valid_until = this.addOneMonth(this.current_date);

    this.contextMenuOptions = [
      // { label: 'Edit', action: 'edit' },
      { label: 'Relationship-Map', action: "openRelationshipMap" },
      { label: 'Batch / Serial Number', action: 'batch_serialno' },

      { label: 'Delete', action: 'delete' }
    ];
  }

  setupEditMode(itemId) {
    //this.title = "Edit Goods Receipt PO";
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(this.itemId);
    this.is_disabled = true;
    // this.contextMenuOptions = [
    //   // { label: 'Edit', action: 'edit' },
    //   { label: 'Relationship-Map', action: "openRelationshipMap" },
    //   { label: 'Serial Number Transcations Report', action: 'serialno_transcation' },
    //   { label: 'Batch Number Transcations Report', action: 'batchno_transcation' },

    //   { label: 'Delete', action: 'delete' }
    // ];
  }

  fetchAdditionalData() {
    // this.warehouseService.getLocationList().subscribe(dataList => {
    //   this.location_list = dataList;
    // });
    // this.warehouseService.getStateList().subscribe(dataList => {
    //   this.state_list = dataList;
    // });
    // this.warehouseService.getSalesempList().subscribe(dataList => {
    //   this.sales_emp_list = dataList;
    // });
    // this.warehouseService.getPaymenttermList().subscribe(dataList => {

    //   this.payment_terms_list = dataList;
    // });
  }


  onCheckboxChange(event: Event, value: number) {
    const checkbox = event.target as HTMLInputElement;
    if (checkbox.checked) {
      if (!this.selectedItems.includes(value)) {
        this.selectedItems.push(value);
      }
    } else {
      const index = this.selectedItems.indexOf(value);
      if (index > -1) {
        this.selectedItems.splice(index, 1);
      }
    }
    this.model.item_listed = this.selectedItems.join(',');
  }

  isCheckboxSelected(value: number): boolean {
    if (!this.model?.item_listed) return false;
    return this.model?.item_listed.split(',').map(Number).includes(value);
  }
  send() { this.ngForm.onSubmit(undefined); }
  saveFormsubmit(f: NgForm) {
    // EDIT MODE: only Branch and Sales Employee can change
    if (this.model.id) {
      if (this.bp_type_flg && !this.model.branch_showroom_id) {
        this.alertService.showAlert("Warning!", "Please select the Branch.", "warning");
        return;
      }
      this.alertService.showConfirm('Are you sure?', 'Do you want to update the Branch / Sales Employee?')
        .then((result) => {
          if (result.isConfirmed) {
            this.updateBranchSalesEmp();
          }
        });
      return;
    }
    if (!this.model.branch_showroom_id) {
      this.alertService.showAlert("Warning!", "Please select the Branch.", "warning");
      return;
    }
    if (!this.model.sales_emp_id) {
      this.alertService.showAlert("Warning!", "Please select the Sales Employee.", "warning");
      return;
    }
    if (this.model.bp_type != 3 && !this.model.vendor?.accounts_receivable_id) {
      this.alertService.showAlert(
        "Warning!",
        "The selected Business Partner does not have a Receivable / Payable Account set. Please set the Receivable Account before saving.",
        "warning"
      );
      return;
    }
    if (this.bp_type_flg) {
      if (!this.model.payment_on_account) {
        const itemsData = this.model.items.filter(existingItem => existingItem.invoice_id && existingItem.is_selected);

        if (itemsData.length == 0) {
          this.alertService.showAlert("Warning!", `Please select atleast one Document`, "warning");
          return;
        }
      }
    }
    else {
      const itemsData = this.model.items.filter(existingItem => existingItem.gl_account_id);

      if (itemsData.length == 0) {
        this.alertService.showAlert("Warning!", `Please select the G/L Account`, "warning");
        return;
      }
    }

    if (this.model.total_amount == 0) {
      this.alertService.showAlert("Warning!", `Total amount Due should not empty.`, "warning");
      return;
    }

    if (!this.model.total_amount || this.model.total_amount <= 0) {
      this.alertService.showAlert("Warning!", "Total Amount Due must be greater than Zero.", "warning");
      return;
    }

    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = dataModel.id;
    let applied_amount = parseFloat(this.model.applied_amount) | 0;
    let total_amount = parseFloat(this.model.total_amount) | 0;
    let diffAmount = applied_amount - total_amount;
    if (diffAmount != 0) {
      this.alertService.showAlert('Warning', diffAmount + ' of the amount to be paid is not matching to existing transcations. Do you want to post this amount as Payment on Account?', 'warning');
      return;
    }
    // console.log(model);
    this.alertService.showConfirm('Are you sure?', 'You cannot change this document after you hvae added it. Continue?')
      .then((result) => {
        if (result.isConfirmed) {
          if (itemId == "" || itemId == undefined) {
            this.saveItem(dataModel);
          }
          else {
            this.updateItem(dataModel);
          }
          // this.apiService.post('purchaseorder/generate', model )
          // .subscribe(
          //     data => {
          //       this.toastr.success(data.message, 'Success');
          //       this.model.items = data.data;
          //         // Optionally handle successful deletion here
          //         console.log('Purchase order generated successfully :');
          //         this.purchaseorderFlg = this.model.items.some(item => item.purchase_order_id != null && item.purchase_order_id !== "");

          //     },
          //     error => {
          //         // Handle error scenario
          //         console.error('Error generate PO item:', error);
          //     }
          //);
          //this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
        } else if (result.isDismissed) {
          // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
        }
      });




  }

  saveItem(model: any) {

    this.apiService.post('incomingpayments/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setIncomingDataList(data.datas);
            if (this.modelType == "Card")
              this.back();
            else {
              this.selectedPayments.emit('');
              this.activeModal.close();
            }
            //this.modalService.close();
            // this.activeModal.close();
          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });

  }
  updateItem(model: any) {
    this.apiService.post('incomingpayments/update/' + model.id, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setIncomingDataList(data.data);
            if (this.modelType == "Card")
              this.back();
            else {
              this.selectedPayments.emit('');
              this.activeModal.close();
            }
          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }

  updateBranchSalesEmp() {
    const payload = {
      branch_showroom_id: this.model.branch_showroom_id,
      sales_emp_id: this.model.sales_emp_id
    };
    this.apiService.post('incomingpayments/updateBranchSalesEmp/' + this.model.id, payload)
      .subscribe(data => {
        if (data.status == "success") {
          this.toastr.success(data.message, 'Success');
          if (data.data) {
            this.masterService.setIncomingDataList(data.data);
          }
          if (this.modelType == "Card")
            this.back();
          else {
            this.selectedPayments.emit('');
            this.activeModal.close();
          }
        }
        else {
          this.toastr.error(data.message, 'Error');
        }
      });
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  setDefaultContactPerson(): void {
    const defaultContact = this.model?.vendor?.contactPersons?.find((person: any) => person.is_default === 1);
    if (defaultContact) {
      this.model.contact_person_id = defaultContact.id;
    }
  }

  changeBPtype() {
    this.model.items = [];
    this.model.vendor_id = '';
    this.model.vendor = { code: '', contactPersons: [] };
    this.model.name = '';
    this.model.bill_to = '';
    this.model.contact_person_id = '';
    this.model.branch_showroom_id = '';
    this.model.sales_emp_id = '';
    this.model.sales_emp = null;
    this.branch_locked = false;
    this.sales_emp_locked = false;
    if (this.model.bp_type != 3) {
      this.bp_type_flg = true;

    }
    else {
      this.bp_type_flg = false;
    }
    this.addInput('');
  }
  calculateSelectedTotal() {
    // Function to calculate total amount of selected items
    let total_amount = 0;
    if (this.model.bp_type != 3) {
      total_amount = this.model.items.filter(item => item.is_selected).reduce((total, item) => total + parseFloat(item.total_payment || 0), 0);
    }
    else {
      total_amount = this.model.items.filter(item => item.gl_account_id).reduce((total, item) => total + parseFloat(item.total_payment || 0), 0);
    }

    let payment_amount = parseFloat(this.model.payment_amount) | 0;
    this.model.open_balance = payment_amount

    this.model.total_amount = (total_amount + payment_amount).toFixed(3);
  }

  updateCustomerOrderNo() {
    const orderNos = (this.model.items || [])
      .filter((item: any) =>
        (item.is_selected || parseFloat(item.total_payment) > 0) && item.customer_order_no
      )
      .map((item: any) => item.customer_order_no);
    const uniqueOrderNos = [...new Set(orderNos)];
    this.model.customer_order_no = uniqueOrderNos.join(', ');
  }



  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "vendor") {
      if (this.model.bp_type == "" || this.model.bp_type == undefined) {
        this.alertService.showAlert("Warning!", "Please select the Business Partner Type.", "warning");
        return;
      }
      let partner_type: any;
      if (this.model.bp_type == "3") {
        partner_type = "All";
      }
      else if (this.model.bp_type == "2") {
        partner_type = "supplier_vendor";
      }
      else if (this.model.bp_type == "1") {
        partner_type = "Customer";
      }
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = partner_type;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        if (this.model.bp_type != 3 && !item.accounts_receivable_id) {
          this.alertService.showAlert(
            "Warning!",
            `${item.name} does not have a Receivable / Payable Account set. Please set the Receivable Account on this Business Partner before selecting it.`,
            "warning"
          );
          modalRef.close();
          return;
        }
        console.log("selected BP", item)
        this.model.vendor = item;
        this.model.vendor_id = item.id;
        this.model.name = item.name;
        this.contact_person_list = item.contactPersons;
        this.model.journal_remarks = "Incoming Payments - " + item.code;
        // console.log('contact_person_list:', this.contact_person_list);

        if (item.branch_showroom_id) {
          this.model.branch_showroom_id = item.branch_showroom_id;
          this.branch_locked = true;
        }
        if (item.sales_emp_id) {
          this.model.sales_emp_id = item.sales_emp_id;
          const matchedEmp = this.sales_emp_list?.find((e: any) => e.id == item.sales_emp_id);
          this.model.sales_emp = matchedEmp ? matchedEmp : { id: item.sales_emp_id, name: '' };
          this.sales_emp_locked = true;
        }

        this.setDefaultContactPerson();
        this.getInvoiceByVendor(item.id, this.model.bp_type);
        modalRef.close();
      });
    }
    else if (type == "payment_terms") {
      const modalRef = this.mService.open('AddpaytermsComponent', modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
    }
    else if (type == "owner") {
      const modalRef = this.mService.open('FindempComponent', modalOptions);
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
    else if (type == 'sales_emp') {
      modalOptions = {
        backdrop: true,
        keyboard: false,
        size: 'xl'
      };
      modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.method = 'AllEmployee';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        if (item) {
          this.model.sales_emp = item;
          this.model.sales_emp_id = item.id;
        }
        modalRef.close();
      });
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
    else if (type == "sales_emp") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'xl'
      };
      modalRef = this.mService.open('SalesempComponent', modalOptions);
    }
    else if (type == "items") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open('FinditemComponent', modalOptions);
      modalRef.componentInstance.item_listed = 3; //purchase item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.items[index].item_no = item.item_no;
        this.model.items[index].item_id = item.id;
        this.model.items[index].quantity = 1;
        this.model.items[index].unit_price = item.unit_price;
        this.model.items[index].uom_code = item.uom_group_id;
        this.model.items[index].tax_code = item.p_tax_group_id;
        this.model.items[index].discount = 0.00;
        this.model.items[index].item_no = item.item_no;
        // this.model.items[index].total = this.calculateTotal(this.model.items[index]);

        // this.updateGrandTotal();

        // this.addInput('');

        modalRef.close();
      });
    }
    else if (type == "enquiry") {
      modalRef = this.mService.open('', modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        // this.getFindItemData(item, 'enquiry')
      });
    }
    else if (type == "quotation") {
      modalRef = this.mService.open('FindquoteComponent', modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('item:', item);

        // this.getFindItemData(item, 'quotation')
        // this.model = item;
        //this.model.remarks = "Copy from Quotation item";
      });
    }
    else if (type == "gl_account") {
      modalRef = this.mService.open(FindcaComponent, modalOptions);
      // modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('item:', item);
        this.model.items[index].gl_account_id = item.id;
        this.model.items[index].gl_account = item;
        this.model.items[index].description = item.account_name;
        this.addInput('');
      });
    }

    else if (type == "receipt") {
      modalRef = this.mService.open('FindreceiptComponent', modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('item:', item);

        // this.getFindItemData(item, 'receipt')
        // this.model = item;
        //this.model.remarks = "Copy from Quotation item";
      });
    }
    else if (type == "payment_means") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'xl'
      };
      if (!this.model.total_amount || this.model.total_amount <= 0) {
        this.alertService.showAlert("Warning!", "Total Amount Due must be greater than Zero.", "warning");
        return;
      }

      modalRef = this.mService.open(PaymentMeansComponent, modalOptions);
      modalRef.componentInstance.overall_amount = this.model.total_amount;
      modalRef.componentInstance.payment_means = this.model.payment_means || {};
      modalRef.componentInstance.editMode = this.is_disabled;
      modalRef.componentInstance.method_type = 'incoming_payments';
      modalRef.componentInstance.paymentMeans.subscribe((item: any) => {
        if (this.is_disabled) { return; }
        console.log('paymentMeans:', item);
        this.model.payment_means = item;
        this.method_type = item.method_type;
        if (item.bank_charges_gl_account_id) {
          this.model.payment_on_account = true;
          this.model.payment_amount = item.bank_charges_amount;
        }
        this.model.applied_amount = item.paid_amount;
        //this.updateGrandTotal();
      });
    }

    //  modalRef.componentInstance.modalRef = modalRef;
  }

  addPayment() {
    // Logic to add payment
  }

  cancel() {
    // Logic to cancel
  }

  deselectAll() {
    // Logic to deselect all
  }

  selectAll() {
    // Logic to select all
  }

  addInSequence() {
    // Logic to add in sequence
  }

  back() {
    // this.router.navigateByUrl('payments/incoming');
    this.tabService.back('/payments/incoming', this.tabId);
  }

  addInput(item: any) {
    const allItemsHaveIds = this.model.items.every(item => item.gl_account_id != '');
    if (allItemsHaveIds) {
      this.model.items.push({
        id: '',
        gl_account_id: '',
        description: '',
        total: '',
        cash_discount_percent: '',
        total_payment: '',
        distr_rule: '',
        remarks: ''
      });

      // Update the grand total
      // this.updateGrandTotal();
    }
  }
  onPayAmountChange(event: any) {
    let payment_amount = (event.target.value);
    // this.model.open_balance = payment_amount

    const total_amount = this.model.items.filter(item => item.is_selected).reduce((total, item) => total + parseFloat(item.total_payment || 0), 0);


    this.model.total_amount = parseFloat(total_amount) + parseFloat(payment_amount || 0);

  }

  onInputChange(event: any, index: number, field: string) {
    if (field == "is_selected") {
      //this.model.items.forEach(i => i.approved_quote = false);
      let val = event.target.checked;
      this.model.items[index][field] = val;
      console.log('rfq:', val);
      let balance_due = this.model.items[index]['balance_due'];
      this.model.items[index]['total_payment'] = balance_due;
      this.updateCustomerOrderNo();
    }
    else if (field == "cash_discount_percent") {
      let val = event.target.value
      this.model.items[index][field] = val;
      let balance_due = this.model.items[index]['balance_due'];
      let cash_discount = balance_due * val / 100;
      this.model.items[index]['cash_discount'] = this.formatNumber(cash_discount);

      let total_payment = balance_due - cash_discount;
      this.model.items[index]['total_payment'] = this.formatNumber(total_payment);


    }
    else if (field == "total_payment") {
      let val = event.target.value;
      let balance_due = this.model.items[index]['balance_due'];
      if (val > balance_due) {
        this.alertService.showAlert("Warning!", "Total Payment value should not greater than Balance Due. Please check.", "warning");
        this.model.items[index][field] = 0;
        this.model.items[index]['cash_discount_percent'] = 0;
        this.model.items[index][field].focus();
        return;
      }
      this.model.items[index][field] = val;
      this.model.items[index]['cash_discount_percent'] = 0;
      this.model.items[index]['cash_discount'] = this.formatNumber(0);

    }
    else if (field == "balance_due") {
      let val = event.target.value
      this.model.items[index][field] = val;
      this.model.items[index]['total_payment'] = this.formatNumber(val);
    }

    else {
      let val = event.target.value
      this.model.items[index][field] = val;


      // this.model.items[index].total = this.calculateTotal(this.model.items[index]);
      // this.updateGrandTotal();

    }
    this.calculateSelectedTotal();
  }

  // viewInvoice(receipt_id: any) {
  //   const modalOptions: NgbModalOptions = {
  //     backdrop: 'static',
  //     keyboard: false,
  //     size: 'lg'
  //   };

  //   const modalRef = this.mService.open(ViewinvoiceComponent, modalOptions);
  //   modalRef.componentInstance.modalRef = modalRef;
  //   modalRef.componentInstance.document_id = receipt_id;
  // }

  formatNumber(value: any): string {

    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(3);
      // return this.decimalPipe.transform(value, '1.2-2'); // Formats the number to 2 decimal places
    }
    return '0.000';
  }

  viewDocument(doc_type, document_id: any) {
    if (doc_type == "SI") {
      this.modalService.viewDocument('Sales Invoice', document_id);
    }
    else if (doc_type == "APAR") {
      this.modalService.viewDocument('Sales Advance Payment', document_id);
    }
    else if (doc_type == "SCM") {
      this.modalService.viewDocument('Sales Credit Memo', document_id);
    }
    else if (doc_type == "PCM") {
      this.modalService.viewDocument('Purchase Credit Memo', document_id);
    }
    else if (doc_type == "Bp Opening") {
      this.modalService.viewDocument('Bp Opening', document_id);
    }
    else if (doc_type == "SVI") {
      this.viewOnAddScreen(AddserviceinvoiceComponent, document_id, 'View Service Invoice');
    }
    else if (doc_type == "SPI") {
      this.viewOnAddScreen(AddSpareInvoiceComponent, document_id, 'View Spare Invoice');
    }
    else if (doc_type == "AMI") {
      this.viewOnAddScreen(AddAmcComponent, document_id, 'View AMC');
    }
  }

  // Opens the record's own Add screen in read-only (viewMode) mode, instead of
  // a separate dedicated view component — matches how other screens (e.g.
  // PMS -> Service Call) show a document's full form for viewing.
  private viewOnAddScreen(component: any, document_id: any, title: string): void {
    const modalOptions: NgbModalOptions = {
      size: 'xl', backdrop: 'static', keyboard: false,
    };
    const modalRef = this.mService.open(component, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.viewMode = true;
    modalRef.componentInstance.itemId = document_id;
    modalRef.componentInstance.title = title;
    modalRef.componentInstance.menuId = this.menuId;
  }

  viewVendorDetails(): void {
    if (!this.model.vendor_id) {
      this.alertService.showAlert('Warning', 'No vendor selected to view.', 'warning');
      return;
    }

    const vendorId = this.model.vendor_id;
    this.tabService.changeMenuType(
      "Edit Business Partner",
      AddpartnerComponent,
      'masters/businesspartner/edit/' + vendorId,
      vendorId,
      18 // Adjust this menu ID as needed
    );
  }


  onRightClick(event: MouseEvent, item: any): void {
    event.preventDefault();
    // console.log("right click")
    this.contextMenu.show(event, item, this.contextMenuOptions);
  }

  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    if (this.contextMainMenuOptions) {
      this.contextMenu.show(event, '', this.contextMainMenuOptions);
    }
  }

  openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap("incoming_payment", this.model.id, "finance");
  }

  private actionMap: { [key: string]: (item: any) => void } = {
    openRelationshipMap: (item) => this.openRelationshipMap(item),
    //   delete: (item) => this.delete(item),

    cancel: (item) => this.cancelAdvance(item),
    close: (item) => this.closeAdvance(item)
    // Add more actions here
  };


  onOptionSelected(data: any): void {
    const option = data.option;
    const item = data.item;

    console.log('Option selected item:', item);
    //alert('Action clicked: ' + option.action); // ✅ DEBUG (remove later)

    const action = this.actionMap[option.action];

    if (action) {
      action(item);
    } else {
      console.error(`Action '${option.action}' is not defined in the action map`);
    }
  }


  cancelAdvance(item: any) {
    const item_id = this.model.id;

    if (!item_id) {
      this.alertService.showAlert('Error', 'Document number not found', 'error');
      return;
    }

    this.alertService.showConfirm('Are you sure?', 'Do you want to cancel this entry?')
      .then((result) => {
        if (result.isConfirmed) {
          this.alertService.promptForDropdown(
            'Choose an option',
            'Please select from the dropdown:',
            ['System Date', 'Document Date'],
            'System Date'
          ).then((inputResult) => {
            if (inputResult.isConfirmed) {
              const comment = inputResult.value?.trim();
              if (!comment) {
                this.alertService.showAlert('Error', 'Option is required to cancel.', 'error');
                return;
              }

              this.alertService.promptForInput(
                'Cancel Remarks',
                'Please enter cancel remarks:'
              ).then((remarksResult) => {
                if (remarksResult.isConfirmed) {
                  const cancel_remarks = remarksResult.value?.trim();
                  if (!cancel_remarks) {
                    this.alertService.showAlert('Error', 'Cancel remarks are required to cancel.', 'error');
                    return;
                  }

                  this.apiService.post(`incomingpayments/cancelEntry/${item_id}`, { comment, cancel_remarks })
                    .subscribe({
                      next: (data: any) => {
                        this.toastr.success('Entry has been cancelled.', 'Success');
                        this.model.status = 'Cancelled';
                        this.model.cancel_remarks = cancel_remarks;
                        if (item) {
                          item.status = 'Cancelled';
                          item.cancel_remarks = cancel_remarks;
                        }
                        if (data && data.data) {
                          this.masterService.setIncomingDataList(data.data);
                        }
                      },
                      error: (err) => {
                        console.error('API Error:', err);
                        this.toastr.error('Failed to cancel entry.', 'Error');
                      }
                    });
                } else {
                  this.alertService.showAlert('Cancelled', 'Operation cancelled.', 'info');
                }
              }).catch((err) => {
                console.error('Prompt error:', err);
                this.alertService.showAlert('Error', 'Unable to collect cancel remarks.', 'error');
              });
            } else {
              this.alertService.showAlert('Cancelled', 'Operation cancelled.', 'info');
            }
          }).catch((err) => {
            console.error('Prompt error:', err);
            this.alertService.showAlert('Error', 'Unable to collect comments.', 'error');
          });
        }
      });
  }

  closeAdvance(item: any) {
    const item_id = this.model.id;

    if (!item_id) {
      alert('Document number not found');
      return;
    }

    if (!confirm('Are you sure you want to close this Advance?')) {
      return;
    }

    this.apiService.get('incomingpayments/close/' + item_id)
      .subscribe({
        next: () => {
          alert('closed successfully');
          item.status = 'Closed';
        },
        error: err => {
          console.error('Close failed', err);
          alert('Failed to close advance');
        }
      });
  }
  getInvoiceByVendor(vendor_id, bp_type) {
    let url_str = "";
    if (bp_type == 1) {
      url_str = 'incomingpayments/getInvoiceByVendor/' + vendor_id
    }
    else if (bp_type == 2) {
      url_str = 'incomingpayments/getPurchaseCreditByVendor/' + vendor_id
    }

    const invoices$ = this.apiService.get(url_str);

    // Customer (bp_type 1) receivables also pull in Service Invoice and Spare
    // Invoice outstanding balances. Each source is fetched independently and a
    // failure on one (e.g. endpoint not available yet) never blocks the others.
    if (bp_type == 1) {
      const serviceInvoices$ = this.apiService
        .get('incomingpayments/getServiceInvoiceByVendor/' + vendor_id)
        .pipe(catchError(() => of({ data: [] })));
      const spareInvoices$ = this.apiService
        .get('incomingpayments/getSpareInvoiceByVendor/' + vendor_id)
        .pipe(catchError(() => of({ data: [] })));
      const amcInstallments$ = this.apiService
        .get('incomingpayments/getServiceAmcByVendor/' + vendor_id)
        .pipe(catchError(() => of({ data: [] })));

      forkJoin([invoices$, serviceInvoices$, spareInvoices$, amcInstallments$]).subscribe(
        ([salesData, serviceData, spareData, amcData]) => {
          // Sales Invoice (and any Credit Memo rows mixed into it, which carry a
          // negative/zero balance_due) keep whatever the existing endpoint returns,
          // unfiltered — only Service/Spare Invoice and AMC installments are
          // restricted to balance > 0.
          const sales = salesData?.data || [];
          const serviceSpare = [
            ...(serviceData?.data || []),
            ...(spareData?.data || []),
            ...(amcData?.data || []),
          ].filter((item: any) => Number(item?.balance_due) > 0);

          this.model.items = [...sales, ...serviceSpare];
        }
      );
      return;
    }

    invoices$.subscribe(
      data => {
        this.model.items = data.data;
      }
    );
  }

  getNextItem() {
    this.apiService.get('incomingpayments/getNextItem')
      .subscribe(
        data => {
          this.model.incoming_no = data.data;
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('incomingpayments/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          if (this.model.sales_emp_id) {
            const emp = this.sales_emp_list?.find((e: any) => e.id == this.model.sales_emp_id);
            this.model.sales_emp = { id: this.model.sales_emp_id, name: this.model.sales_emp_name || emp?.name || '' };
          }
          this.updateCustomerOrderNo();
          // this.model.sub_total = this.formatNumber(this.model.sub_total);
          // this.model.discount = this.formatNumber(this.model.discount);
          // this.model.tax = this.formatNumber(this.model.tax);
          // this.model.round_off = this.formatNumber(this.model.round_off);
          // this.model.total = this.formatNumber(this.model.total);
          this.model.items.push({
            id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
            discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
          });

          // this.changeBPtype();
          if (this.model.bp_type != 3) {
            this.bp_type_flg = true;

          }
          else {
            this.bp_type_flg = false;
          }
          this.initializeContextMenus();

        }
      );
  }

  initializeContextMenus() {

    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('incoming_payment', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('incoming_payment', this.model);
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.payment_terms_list = dataList?.payment_terms_list;
          this.item_list = dataList?.item_list;
          this.cost_heads_list = dataList?.cost_heads_list;
          // this.company_list = dataList?.company_list || [];
          this.branchshowroom_list = dataList?.branchshowroom_list;
          this.sales_emp_list = dataList?.sales_emp_list || [];
          this.enable_branch = this.tabService.getEnableBranch();
          this.payment_terms_list = dataList?.payment_terms_list;

          this.item_list = dataList?.item_list;
          this.cost_heads_list = dataList?.cost_heads_list;


        });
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
  openCostProfitModal(type: string, cost_head_id: any, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "cost_profit_center") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindCostProfitCenterComponent, modalOptions);
      modalRef.componentInstance.cost_head_id = cost_head_id;
      modalRef.componentInstance.method_type = 'costprofit_distribution';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.items[index][this.getCostHeadKey(cost_head_id)] = item.id
        this.model.items[index][this.getCostHeadCode(cost_head_id)] = item.code;
        this.model.items[index][this.getCostHeadType(cost_head_id)] = item.type;
        // this.model.items[index][this.getCostHeadKey(cost_head_id)].name = item.name;
        modalRef.close();
      });


    }
  }
  findRecord() {
    this.title = "View Incoming Payments";
    this.isReadOnly = false;
    this.model = { items: [{ id: '' }] }
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'incomingpayments');
  }

  addNewRecord() {
    this.title = "View Incoming Payments";
    this.title = "Add Incoming Payments";
    this.iconButtonService.addNewRecord('incomingpayments', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Incoming Payments";
    this.iconButtonService.previousRecord(this.model.id, 'incomingpayments').then(response => {
      if (this.model.bp_type != 3) {
        this.bp_type_flg = true;

      }
      else {
        this.bp_type_flg = false;
      }
    });
  }

  nextRecord() {
    this.title = "View Incoming Payments";
    this.iconButtonService.nextRecord(this.model.id, 'incomingpayments').then(response => {
      if (this.model.bp_type != 3) {
        this.bp_type_flg = true;

      }
      else {
        this.bp_type_flg = false;
      }
    });;
  }

  firstRecord() {
    this.title = "View Incoming Payments";
    this.iconButtonService.firstRecord('incomingpayments', this.model.id).then(response => {
      if (this.model.bp_type != 3) {
        this.bp_type_flg = true;

      }
      else {
        this.bp_type_flg = false;
      }
    });
  }

  async lastRecord() {
    this.title = "View Incoming Payments";
    await this.iconButtonService.lastRecord(this.model.id, 'incomingpayments').then(response => {
      if (this.model.bp_type != 3) {
        this.bp_type_flg = true;

      }
      else {
        this.bp_type_flg = false;
      }
    });
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'incomingpayments');
  }

  async duplicateRecord() {
    this.title = "Add Incoming Payments";
    await this.iconButtonService.duplicateRecord('incomingpayments', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'incomingpayments');
  }

  viewReport() {
    // this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
    this.iconButtonService.downloadPdf(this.model, 'incoming_payments');

  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'incomingpayments');
    //  this.model.sub_total = this.formatNumber(this.model.sub_total);
    //   this.model.discount = this.formatNumber(this.model.discount);
    //   this.model.tax = this.formatNumber(this.model.tax);
    //   this.model.round_off = this.formatNumber(this.model.round_off);
    //   this.model.total = this.formatNumber(this.model.total);
    //   this.model.items.push({
    //     id: '',
    //     item_id: '',
    //     item_no: '',
    //     quantity: '',
    //     unit_price: '',
    //     cog_distr_rule: '',
    //     discount: 0.0,
    //     distr_rule: '',
    //     tax_code: '',
    //     total: '',
    //     uom_code: '',
    //     remarks: '',
    //     cost_center_id: '',
    //     quotation_quantity: '',
    //   });
    this.isReadOnly = true;
  }

  ngOnDestroy() {
    // Unsubscribe to avoid memory leaks
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;

    // Check if the Tab key is pressed and the input field is empty
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();  // Prevent the default tab behavior if needed
      this.openAddModal(modelType, index)
    }

  }

  preventNegative(event: KeyboardEvent): void {
    // Prevent input of the '-' key
    if (event.key === '-' || event.key === '+' || event.key === 'e') {
      event.preventDefault();
    }
  }

  restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault(); // Prevent the default behavior of increasing/decreasing the value
    }
  }

}
