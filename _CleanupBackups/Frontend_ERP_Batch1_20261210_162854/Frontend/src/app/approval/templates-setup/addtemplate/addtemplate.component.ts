import { Component, ElementRef, Input, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { Subscription } from 'rxjs';
import { AlertService } from 'src/app/_services/alert.service';
import { ApiService } from 'src/app/_services/api.service';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { FindbppComponent } from 'src/app/masters/bpproject/findbpp/findbpp.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { PaymentMeansComponent } from 'src/app/masters/payment-means/payment-means.component';
import { FinduserComponent } from 'src/app/masters/users/finduser/finduser.component';
import { WarehousesComponent } from 'src/app/masters/warehouses/warehouses.component';
import { ViewinvoiceComponent } from 'src/app/purchase/ap-invoice/viewinvoice/viewinvoice.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { UsersComponent } from 'src/app/users/users.component';
import { FindstageComponent } from '../../stages-setup/findstage/findstage.component';

@Component({
  selector: 'app-addtemplate',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './addtemplate.component.html',
  styleUrl: './addtemplate.component.scss'
})
export class AddtemplateComponent {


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
    // {
    //   name: 'Back',
    //   onclickevent: () => this.back()
    // }
  ];

  @Input() itemId: any = { id: "" };
  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  isReadOnly: boolean = true;
  print_flg: boolean;
  private subscription: Subscription;

  loading = false;
  btnName: any;
  searchIconActive: boolean;
  payment_terms_list: any;
  current_date = new Date();
  id: any;
  contact_person_list: any;
  title: string;
  model: any = {
    name: '', description: '',
    originators: [{ id: '', user_id: '', user_name: '', department_id: '' }],
    document_type: null, // for radio button selection
    document_approval: [],
    approval_stage: [{ id: '', stage_id: '', stage_name: '', stage_description: '' }],
  };
  editMode: boolean;
  selectedItems: any;
  item_list: any;
  department_list: any = [];
  @ViewChild('f') ngForm: NgForm;
  document_category_list: any;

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
    //  public activeModal: NgbActiveModal,
    private contextMenuService: ContextmenuService,
    private iconButtonService: IconButtonService
  ) { }

  ngOnInit() {
    // this.contextMenuOptions = this.contextMenuService.getContextMenuOptions('incoming_payment');
    // this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions('incoming_payment');
    // this.subscription = this.iconButtonService.model$.subscribe((data) => {
    //   if (data) {
    //     this.model = data;
    //     console.log('Received model data in parent:', this.model);
    //   }
    // });

    if (this.itemId?.id == "") {
      this.title = "Add Approval Templates - Setup";
      this.btnName = "Save";
      // this.getNextItem();

      // let posting_date = this.current_date.toISOString().slice(0, 10);
      // this.model.posting_date = posting_date;
      // this.model.due_date = posting_date; //this.addOneMonth(this.current_date);
      // this.model.document_date = posting_date;
    }
    else {
      this.title = "Edit Approval Templates - Setup";
      this.editMode = true;
      this.btnName = "Update";
      this.getItemData(this.itemId?.id);

    }

    this.getDropdownData();
    // this.getApprovalDocument();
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
    //   console.log("Payment term:", dataList );
    //   this.payment_terms_list = dataList;
    // });


  }

  // onCheckboxChange(value: number, event: Event) {
  //   const checkbox = event.target as HTMLInputElement;
  //   if (checkbox.checked) {
  //     if (!this.selectedItems.includes(value)) {
  //       this.selectedItems.push(value);
  //     }
  //   } else {
  //     const index = this.selectedItems.indexOf(value);
  //     if (index > -1) {
  //       this.selectedItems.splice(index, 1);
  //     }
  //   }
  //   this.model.document_approval = this.selectedItems.join(',');
  // }

  // Method to handle radio button change
  onRadioChange(centerId: number) {
    // Reset document_approval if the document_type changes
    if (this.model.document_type !== centerId) {
      this.model.document_approval = [];
    }
    this.model.document_type = centerId;
  }

  // Check if the checkbox should be disabled
  isCheckboxDisabled(centerId: number): boolean {
    return this.model.document_type !== centerId;
  }
  // Method to handle checkbox state
  onCheckboxChange(childId: number, event: Event) {
    const isChecked = (event.target as HTMLInputElement).checked;

    if (isChecked) {
      // If the checkbox is checked, add the childId to the array
      this.model.document_approval.push(childId);
    } else {
      // If the checkbox is unchecked, remove the childId from the array
      const index = this.model.document_approval.indexOf(childId);
      if (index > -1) {
        this.model.document_approval.splice(index, 1);
      }
    }

    console.log('Updated document_approval:', this.model.document_approval);
  }


  isCheckboxSelected(value: number): boolean {
    if (!this.model?.item_listed) return false;
    return this.model?.item_listed.split(',').map(Number).includes(value);
  }
  send() { this.ngForm.onSubmit(undefined); }
  saveFormsubmit(f: NgForm) {

    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = dataModel.id;


    const originatorsData = this.model.originators.filter(existingItem => existingItem.user_id && existingItem.user_id !== '');

    if (originatorsData.length == 0) {
      this.alertService.showAlert("Warning!", `Originators should not be left empty.`, "warning");
      return;
    }

    const documentsData = this.model.document_approval;

    if (documentsData.length == 0) {
      this.alertService.showAlert("Warning!", `At least one document type must be selected.`, "warning");
      return;
    }

    const stageData = this.model.approval_stage.filter(existingItem => existingItem.stage_id && existingItem.stage_id !== '');

    if (stageData.length == 0) {
      this.alertService.showAlert("Warning!", `Stage should not be left empty.`, "warning");
      return;
    }
    // console.log(model);
    this.alertService.showConfirm('Are you sure?', 'You want to add this template. Continue?')
      .then((result) => {
        if (result.isConfirmed) {
          if (itemId == "" || itemId == undefined) {
            this.saveItem(dataModel);
          }
          else {

            this.updateItem(dataModel);
          }

        } else if (result.isDismissed) {
          // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
        }
      });




  }

  saveItem(model: any) {

    this.apiService.post('approvaltemplate/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
            // this.back();
            this.modalService.close();
            // this.activeModal.close();
          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('approvaltemplate/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);


            this.modalService.close();

          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }

  deleteStage(item: any, index: number): void {
    const item_id = item.id;
    if (item_id === "" || item_id === null || item_id === undefined) {
      // Remove the item from the array using splice
      this.model.approval_stage.splice(index, 1);
      // Ensure change detection picks up the change
      this.model.approval_stage = [...this.model.approval_stage];
    } else {
      this.apiService.get('approvaltemplate/deleteStage/' + item_id)
        .subscribe(
          data => {
            if (data.status == 'success') {
              this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
              this.model.approval_stage.splice(index, 1);
              this.model.approval_stage = [...this.model.approval_stage];
            }
            else {
              this.alertService.showAlert('Warning!', data.message, 'error');
            }
          },
          error => {
            // Handle error scenario
            console.error('Error deleting item:', error);
            this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
          }
        );
    }
  }

  deleteOriginators(item: any, index: number): void {
    const item_id = item.id;
    if (item_id === "" || item_id === null || item_id === undefined) {
      // Remove the item from the array using splice
      this.model.originators.splice(index, 1);
      // Ensure change detection picks up the change
      this.model.originators = [...this.model.items];
    } else {
      this.apiService.get('approvaltemplate/deleteOriginators/' + item_id)
        .subscribe(
          data => {
            if (data.status == 'success') {
              this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
              this.model.originators.splice(index, 1);
              this.model.originators = [...this.model.originators];
            }
            else {
              this.alertService.showAlert('Warning!', data.message, 'error');
            }
          },
          error => {
            // Handle error scenario
            console.error('Error deleting item:', error);
            this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
          }
        );
    }
  }


  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  setDefaultContactPerson(): void {
    const defaultContact = this.model.vendor.contactPersons.find((person: any) => person.is_default === 1);
    if (defaultContact) {
      this.model.contact_person_id = defaultContact.id;
    }
  }
  calculateSelectedTotal() {
    // Function to calculate total amount of selected items
    const total_amount = this.model.items.filter(item => item.is_selected).reduce((total, item) => total + (item.total_payment || 0), 0);

    let payment_amount = parseFloat(this.model.payment_amount) | 0;
    this.model.open_balance = payment_amount

    this.model.total_amount = total_amount + payment_amount;
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "vendor") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "All";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.vendor = item;
        this.model.vendor_id = item.id;
        this.model.name = item.name;
        this.contact_person_list = item.contactPersons;
        this.model.journal_remarks = "Incoming Payments - " + item.code;
        // console.log('contact_person_list:', this.contact_person_list);
        this.setDefaultContactPerson();
        this.getInvoiceByVendor(item.id);
        modalRef.close();
      });
    }
    else if (type == "payment_terms") {
      const modalRef = this.mService.open('AddpaytermsComponent', modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
    }
    else if (type == "approval_stage") {
      const modalRef = this.mService.open(FindstageComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse

        const itemExists = this.model.approval_stage.some(existingItem => existingItem.stage_id === item.id);
        if (!itemExists) {
          this.model.approval_stage[index].stage_id = item.id;
          this.model.approval_stage[index].stage_name = item.stage_name;
          this.model.approval_stage[index].stage_description = item.stage_description;
          this.addInputStage('');
          modalRef.close();
        }
        else {
          this.alertService.showAlert("Warning!", `Stage  ${item.stage_name} already exists.`, "warning");

        }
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
    else if (type == "users") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FinduserComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        const users = Array.isArray(item) ? item : [item];
        let targetIndex = index;
        users.forEach((u: any) => {
          const itemExists = this.model.originators.some((existingItem: any) => existingItem.user_id === u.id);
          if (!itemExists) {
            if (this.model.originators[targetIndex] && !this.model.originators[targetIndex].user_id) {
              this.model.originators[targetIndex].user_name = u.name;
              this.model.originators[targetIndex].user_id = u.id;
              this.model.originators[targetIndex].department_id = u.department_id;
            } else {
              this.model.originators.push({
                id: '',
                user_id: u.id,
                user_name: u.name,
                department_id: u.department_id
              });
            }
            this.addInput('');
            targetIndex++;
          } else {
            this.alertService.showAlert("Warning!", `Username ${u.name} already exists.`, "warning");
          }
        });
        modalRef.close();
      });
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
    else if (type == "orders") {
      modalRef = this.mService.open('FindorderComponent', modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('item:', item);

        // this.getFindItemData(item, 'orders')
        // this.model = item;
        //this.model.remarks = "Copy from Quotation item";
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
      modalRef = this.mService.open(PaymentMeansComponent, modalOptions);
      modalRef.componentInstance.overall_amount = this.model.total_amount;
      modalRef.componentInstance.payment_means = this.model.payment_means || {};
      modalRef.componentInstance.paymentMeans.subscribe((item: any) => {
        console.log('paymentMeans:', item);
        this.model.payment_means = item;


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
    this.router.navigateByUrl('payments/incoming');
  }

  addInput(item: any) {
    const allItemsHaveIds = this.model.originators.every(item => item.user_id != '');
    if (allItemsHaveIds) {
      this.model.originators.push({
        id: '',
        user_id: '',
        user_name: '',
        department_id: '',

      });

      // Update the grand total
      // this.updateGrandTotal();
    }
  }

  get emptyRows() {
    const minRows = 7;
    const itemsLength = this.model.originators.length;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }

  addInputStage(item: any) {
    const allItemsHaveIds = this.model.approval_stage.every(item => item.stage_id != '');
    if (allItemsHaveIds) {
      this.model.approval_stage.push({
        id: '',
        stage_id: '',
        stage_name: '',
        stage_description: '',
      });

      // Update the grand total
      // this.updateGrandTotal();
    }
  }

  onInputChange(event: any, index: number, field: string) {
    if (field == "is_selected") {
      //this.model.items.forEach(i => i.approved_quote = false);
      let val = event.target.checked;
      this.model.items[index][field] = val;
      console.log('rfq:', val);
      this.calculateSelectedTotal();
    }
    else {
      let val = event.target.value
      this.model.items[index][field] = val;


      // this.model.items[index].total = this.calculateTotal(this.model.items[index]);
      // this.updateGrandTotal();

    }
  }

  viewInvoice(receipt_id: any) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };

    const modalRef = this.mService.open(ViewinvoiceComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.receipt_id = receipt_id;
  }

  onRightClick(event: MouseEvent, item: any): void {
    event.preventDefault();
    // console.log("right click")
    this.contextMenu.show(event, item, this.contextMenuOptions);
  }

  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    //console.log("right click")
    this.contextMenu.show(event, '', this.contextMainMenuOptions);
  }

  onOptionSelected(data: any): void {
    const option = data.option;
    const item = data.item;
    console.log('Option selected item:', item);
    // Handle the option action (edit/delete/etc.)
    switch (option.action) {
      case 'edit':
        // Handle edit action
        break;
      case 'delete':
        // Handle delete action
        break;

      case 'openRelationshipMap':
        // Handle openRelationshipMap action
        this.modalService.openRelationshipMap("purchase_indent", this.id, "purchase");
        break;
      // Add more cases as needed
    }
  }

  getInvoiceByVendor(vendor_id) {
    this.apiService.get('approvaltemplate/getInvoiceByVendor/' + vendor_id)
      .subscribe(
        data => {
          this.model.items = data.data;
        }
      );
  }

  getNextItem() {
    this.apiService.get('approvaltemplate/getNextItem')
      .subscribe(
        data => {
          this.model.incoming_no = data.data;
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('approvaltemplate/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.addInput('');
          this.addInputStage('');
        }
      );
  }

  // getApprovalDocument(){
  //   this.apiService.get('common/getDropdownData')
  //     .subscribe(
  //       data => {
  //         //  console.log(data.message);
  //         var dataList = data.data;

  //         this.department_list = dataList?.department_list;

  //         this.item_list = dataList?.item_list;

  //       });
  // }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;

          this.department_list = dataList?.department_list;
          this.document_category_list = dataList?.document_category_list;
          this.item_list = dataList?.item_list;

        });
  }

  findRecord() {
    this.title = "View Incoming Payments";
    this.isReadOnly = false;
    this.model = { items: [{ id: '' }] }
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'approvaltemplate');
  }

  addNewRecord() {
    this.title = "View Incoming Payments";
    this.title = "Add Incoming Payments";
    this.iconButtonService.addNewRecord('approvaltemplate');
  }

  previousRecord() {
    this.title = "View Incoming Payments";
    this.iconButtonService.previousRecord(this.findNo, 'approvaltemplate');
  }

  nextRecord() {
    this.title = "View Incoming Payments";
    this.iconButtonService.nextRecord(this.findNo, 'approvaltemplate');
  }

  firstRecord() {
    this.title = "View Incoming Payments";
    this.iconButtonService.firstRecord('approvaltemplate');
  }

  async lastRecord() {
    this.title = "View Incoming Payments";
    await this.iconButtonService.lastRecord(this.findNo, 'approvaltemplate');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'approvaltemplate');
  }

  async duplicateRecord() {
    this.title = "Add Incoming Payments";
    await this.iconButtonService.duplicateRecord('approvaltemplate', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'approvaltemplate');
  }

  viewReport() {
    this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'approvaltemplate');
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

}
