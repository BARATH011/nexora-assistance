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
import { FindqueryComponent } from '../../queries/findquery/findquery.component';

@Component({
  selector: 'app-addsetup',
   
  templateUrl: './addsetup.component.html',
  styleUrl: './addsetup.component.scss'
})
export class AddsetupComponent {
  
      
    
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
      frequency_list:any = ['Minutes', 'Hours', 'Days', 'Weeks', 'Month'];
      priority_list:any = ['Low', 'Normal', 'High'];
      days_list:any = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      month_days_list: number[] = Array.from({ length: 30 }, (_, i) => i + 1);
      contact_person_list: any;
      title: string;
      model: any = {
        name: '', description: '', query_name:'', frequency_time:'', frequency:'Minutes',no_of_frequency:1, frequency_day:'',
        users: [{ id: '', user_id: '', user_name:'', department_id: '' }],
       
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
            this.title = "Add Alert - Setup";
            this.btnName = "Save";
           // this.getNextItem();
           this.getUserData();
            // let posting_date = this.current_date.toISOString().slice(0, 10);
            // this.model.posting_date = posting_date;
            // this.model.due_date = posting_date; //this.addOneMonth(this.current_date);
            // this.model.document_date = posting_date;
          }
          else {
            this.title = "Edit Alert - Setup";
            this.editMode = true;
            this.btnName = "Update";
            this.getItemData(this.itemId?.id);
    
          }
        
      //  this.getDropdownData();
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
        
        // console.log(model);
        this.alertService.showConfirm('Are you sure?', 'You want to add this setup. Continue?')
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
    
        this.apiService.post('alertsetup/add', model)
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
                this.toastr.success(data.message, 'Error');
              }
            });
    
      }
    
      updateItem(model: any) {
    
        let itemId = model.id;
        this.apiService.post('alertsetup/update/' + itemId, model)
          .subscribe(
            data => {
              if (data.status == "success") {
                this.toastr.success(data.message, 'Success');
                this.masterService.setDataList(data.data);
    
    
                this.modalService.close();
    
              } else {
                this.toastr.success(data.message, 'Error');
              }
            });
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
        if (type == "query") {
          const modalRef = this.mService.open(FindqueryComponent, modalOptions);
          modalRef.componentInstance.modalRef = modalRef;
        
          modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
            // Check if warehouse with the same id already exists in selected_whse
            //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
            this.model.query = item;
            this.model.query_id = item.id;
            this.model.query_name = item.name;
           
            modalRef.close();
          });
        }
        
       
         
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
        this.apiService.get('alertsetup/getInvoiceByVendor/' + vendor_id)
          .subscribe(
            data => {
              this.model.items = data.data;
            }
          );
      }
    
      getNextItem() {
        this.apiService.get('alertsetup/getNextItem')
          .subscribe(
            data => {
              this.model.incoming_no = data.data;
            }
          );
      }
      getUserData(){
        this.apiService.get('alertsetup/getUsersById')
        .subscribe(
          data => {
            this.model = data.data;
          
          }
        );
      }
      getItemData(item_id: any) {
        this.apiService.get('alertsetup/' + item_id)
          .subscribe(
            data => {
              this.model = data.data;
            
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
        this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'alertsetup');
      }
    
      addNewRecord() {
        this.title = "View Incoming Payments";
        this.title = "Add Incoming Payments";
        this.iconButtonService.addNewRecord('alertsetup');
      }
    
      previousRecord() {
        this.title = "View Incoming Payments";
        this.iconButtonService.previousRecord(this.findNo, 'alertsetup');
      }
    
      nextRecord() {
        this.title = "View Incoming Payments";
        this.iconButtonService.nextRecord(this.findNo, 'alertsetup');
      }
    
      firstRecord() {
        this.title = "View Incoming Payments";
        this.iconButtonService.firstRecord('alertsetup');
      }
    
      async lastRecord() {
        this.title = "View Incoming Payments";
        await this.iconButtonService.lastRecord(this.findNo, 'alertsetup');
      }
    
      printRecord() {
        this.iconButtonService.printRecord(this.printContent, 'alertsetup');
      }
    
      async duplicateRecord() {
        this.title = "Add Incoming Payments";
        await this.iconButtonService.duplicateRecord('alertsetup', this.model);
      }
    
      excelRecord() {
        this.iconButtonService.excelRecord(this.model, 'alertsetup');
      }
    
      viewReport() {
        this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
      }
    
      onEnterKeyPressed(event: Event) {
        this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'alertsetup');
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
    