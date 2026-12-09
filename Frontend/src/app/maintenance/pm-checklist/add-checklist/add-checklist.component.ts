import { Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChild, ViewChildren } from '@angular/core';
  import { ActivatedRoute, Router } from '@angular/router';
  import { ApiService } from 'src/app/_services/api.service';
  import { ModalService } from 'src/app/_services/modal.service';
  import { NgForm } from '@angular/forms';
  import { ToastrService } from 'ngx-toastr';
  import { DattaConfig } from 'src/app/app-config';
  
  
  import { MasterdataService } from 'src/app/_services/masterdata.service';
  
  import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
  import { WarehouseService } from 'src/app/_services/warehouse.service';
  
  import { TreeNode } from 'src/app/_interface/tree-node';
  import { LocationComponent } from 'src/app/masters/location/location.component';
  import { StatesComponent } from 'src/app/masters/states/states.component';
  import { WarehousesComponent } from 'src/app/masters/warehouses/warehouses.component';
  import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
  import { SalesempComponent } from 'src/app/masters/salesemp/salesemp.component';
  import { AddpaytermsComponent } from 'src/app/masters/paymentterms/addpayterms/addpayterms.component';
  import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
  import { FindbppComponent } from 'src/app/masters/bpproject/findbpp/findbpp.component';
  import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
  import { SharedModule } from 'src/app/theme/shared/shared.module';
  import { DecimalPipe } from '@angular/common';
  import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
  import { ContextmenuService } from 'src/app/_services/contextmenu.service';
  
  import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
  import { PaymentMeansComponent } from 'src/app/masters/payment-means/payment-means.component';
  import { IconButtonService } from 'src/app/_services/icon-button.service';
  import { Subscription } from 'rxjs';
  import { AlertService } from 'src/app/_services/alert.service';
  import { UserAccessService } from 'src/app/_services/user-access.service';
  
  
  import { FindOpertaionComponent } from 'src/app/masters/operations/find-opertaion/find-opertaion.component';
  import { FindorderComponent } from 'src/app/sales/orders/findorder/findorder.component';
  import { FindSalesOrderComponent } from 'src/app/sales/orders/find-sales-order/find-sales-order.component';
  
  import { FindShiftComponent } from 'src/app/masters/shift/find-shift/find-shift.component';
import { FindActivityComponent } from '../../activity/find-activity/find-activity.component';
@Component({
  selector: 'app-add-checklist',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-checklist.component.html',
  styleUrl: './add-checklist.component.scss',
  providers: [DecimalPipe]
})
export class AddChecklistComponent {
   
   
    
      @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
      contextMenuOptions = [
        // { label: 'Edit', action: 'edit' },
        // { label: 'Relationship-Map', action: "openRelationshipMap" },
        //  { label: 'Serial Number Transcations Report', action: 'serialno_transcation' },
        //  { label: 'Batch Number Transcations Report', action: 'batchno_transcation' },
        { label: 'Delete', action: 'delete' }
      ];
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
    
    
      @ViewChild('findNo', { static: false }) findNo!: ElementRef;
      @ViewChild('printContent', { static: false }) printContent!: ElementRef;
      isReadOnly: boolean = true;
      print_flg: boolean;
      private subscription: Subscription;
      price_list: any = [];
      bom_type_list: any = [
        { id: 'Assembly', name: 'Assembly' },
        { id: 'Production', name: 'Production' }
      ];
      fileUrl = DattaConfig.fileUrl;
      types = "work_order";
      title: any = "";
      model: any = {
        type_id: "", 
        checklist_no:'',
        checklist_type: "", 
        freq_in_kmhr: "", 
        freq_type:'',
        frequency:'',
        name: "", 
        category_id:'',
        is_active: true,
        items:[{id:'',activity_id:'', activity_name:'', parameter:'', method:'', remarks:''}],
        preparedBy:{name:''},
        authorisedBy:{name:''}
      };
      loading = false;
      returnUrl: string | undefined;
      //@Output() dataList: any[];
      @Input() itemId: any = { id: '' };
    
      @ViewChild('fileInput') fileInput!: ElementRef;
      @ViewChild('f') ngForm: NgForm;
      country_list: any;
      @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
      state_list: any = [];
      errors: Array<string> = [];
      item_service_type_list: any = [{ id: 'Item', name: 'Item' }, { id: 'Service', name: 'Service' },]
        ;
      fileExt: string = "JPG, GIF, PNG, PDF";
      maxFiles: number = 5;
      maxSize: number = 5; // 5MB
      editMode: boolean = false;
      accountData: any;
      sales_emp_list: any;
      location_list: any = [];
      items_list: any = [];
      btnName: any;
      searchIconActive: boolean;
      employee_list: any;
      current_date = new Date();
      id: any;
      contact_person_list: any;
      grandTotal: any;
      item_list: any;
      // status_list: any = [
      //   { id: 1, name: 'Open' },
      //   { id: 2, name: 'Closed' }
      // ];
      uom_group_list: any;
      cost_center_list: any;
      frequency_list: any = ["Daily",
        "Weekly",
        "Monthly",
        "Quarterly",
        "Half Yearly",
        "Annually",
        ];
    
      type_list:any =[
        // {id:1, name:'MC - Machine'},
        // {id:2, name:'EQ - Equipment'},
        // {id:3, name:'IN - Instrument'},
        // {id:4, name:'VH - Vehicle'}
      ]
      checklist_type_list: any = ['Pre-use Inspection'];
      freq_list: any = ['Yes', 'No'];
      freq_type_list:any = ['KM', 'Hrs'];
      vehicle_category_list: any = [];
      status_list: any = ['Pending', 'Completed']
      //iconButtonConfig: { name: string; action: string }[];
      formChanged: any = false;
      chartaccount_list: any;
      private menuId = 135; // The ID for this menu
      public userPermissions: any = {};
      table_type: any;
      table_index: any;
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
        private decimalPipe: DecimalPipe,
        private contextMenuService: ContextmenuService,
        private alertService: AlertService,
        public activeModal: NgbActiveModal,
        private iconButtonService: IconButtonService,
        private userAccessService: UserAccessService,
      ) { }
    
      ngOnInit() {
        this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
        this.title = this.userPermissions.title;
    
        //  this.contextMenuOptions = this.contextMenuService.getContextMenuOptions('sales_invoice');
        //  this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions('sales_invoice');
        // this.subscription = this.iconButtonService.model$.subscribe((data) => {
        //   if (data) {
        //     this.model = data;
        //     console.log('Received model data in parent:', this.model);
        //   }
        // });
        this.route.params.subscribe(params => {
    
          // if (Object.keys(params).length === 0) {
          //   this.id = '';
          // } else {
          //   this.id = params['id'] || '';
          // }
          
         // console.log("branchId:", params);
         this.getDropdownData();
          if (this.itemId?.id == "") {
            // this.title = "Add Bill of Materials";
            this.btnName = "Save";
            this.getNextItem();
           
            // let invoice_date = this.current_date.toISOString().slice(0, 10);
            // this.model.invoice_date = invoice_date;
            // // this.model.posting_date = this.addOneMonth(this.current_date);
            // this.model.posting_date = invoice_date;
          }
          else {
            //this.status_list = ['Planned', 'Released', 'Closed']
            //  this.title = "Edit Bill of Materials";
            this.editMode = true;
            this.btnName = "Update";
            this.getItemData(this.itemId?.id);
            // setTimeout(() => {
            //   this.selectCountry(this.model.country_id); 
            // }, 2000);
          }
        });
       
        // this.warehouseService.getLocationList().subscribe(dataList => {
        //   this.location_list = dataList;
        // });
        // this.warehouseService.getStateList().subscribe(dataList => {
        //   this.state_list = dataList;
        // });
        // this.warehouseService.getSalesempList().subscribe(dataList => {
        //   this.sales_emp_list = dataList;
        // });
      }
    
    
    
      addInput(item: any) {
        const allItemsHaveIds = this.model.items.every(item => item.activity_id != '');
        if (allItemsHaveIds) {
          this.model.items.push({
            id:'',activity_id:'', activity_name:'', parameter:'', method:'', remarks:''
          });
    
          // Update the grand total
           
        }
      }
    
    
     
    
       
     
     
      send() { this.ngForm.onSubmit(undefined); }
      saveFormsubmit(f: NgForm) {
    
        let dataModel = this.model;
        console.log("dataModel:", dataModel)
        let itemId = dataModel.id;
        const itemsData = this.model.items.filter(existingItem => existingItem.activity_id && existingItem.activity_id !== '');

        if (itemsData.length == 0) {
          this.alertService.showAlert("Warning!", `Activity should not be left empty.`, "warning");
          return;
        }
    
    
        if (itemId == "" || itemId == undefined) {
          this.saveItem(dataModel);
        }
        else {
    
          this.updateItem(dataModel);
        }
    
    
      }
    
      getNextItem() {
        this.apiService.get('pmchecklist/getNextItem')
          .subscribe(
            data => {
              this.model.checklist_no = data.data;
            }
          );
      }
    
      getItemData(item_id: any) {
        this.apiService.get('pmchecklist/' + item_id)
          .subscribe(
            data => {
              this.model = data.data;
              // this.model.sub_total = this.formatNumber(this.model.sub_total);
              // this.model.discount = this.formatNumber(this.model.discount);
              // this.model.tax = this.formatNumber(this.model.tax);
              // this.model.round_off = this.formatNumber(this.model.round_off);
              // this.model.total = this.formatNumber(this.model.total);
              // this.updateTotal();
              this.addInput('');
              // this.model.items.push({
              //   id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
              //   discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
              // });
            }
          );
      }
   
    
      getDropdownData() {
        this.apiService.get('common/getDropdownData')
          .subscribe(
            data => {
              //  console.log(data.message);
              var dataList = data.data;
             // this.sales_emp_list = dataList?.sales_emp_list;
              this.employee_list = dataList?.emp_list;
             // this.uom_group_list = dataList?.uom_group_list;
              this.location_list = dataList?.location_list;
              this.cost_center_list = dataList?.cost_center_list;
              this.item_list = dataList?.item_list;
              this.type_list = dataList?.type_list;
              this.vehicle_category_list = dataList?.vehicle_category_list;
            });
      }
    
     
    
      saveItem(model: any) {
    
        this.apiService.post('pmchecklist/add', model)
          .subscribe(
            data => {
              if (data.status == "success") {
                this.toastr.success(data.message, 'Success');
                this.masterService.setChecklistDataList(data.data);
                //this.back();
                //this.modalService.close();
                 this.activeModal.close();
              }
              else {
                this.toastr.error(data.message, 'Error');
              }
            });
    
      }
    
      updateItem(model: any) {
    
        let itemId = model.id;
        this.apiService.post('pmchecklist/update/' + itemId, model)
          .subscribe(
            data => {
              if (data.status == "success") {
                this.toastr.success(data.message, 'Success');
                this.masterService.setChecklistDataList(data.data);
                //this.back();
                //this.modalService.close();
                 this.activeModal.close();
              } else {
                this.toastr.error(data.message, 'Error');
              }
            });
      }
    
       
    
      toggleSearchIcon(active: boolean) {
        this.searchIconActive = active;
      }
    
      toggleLock(event: any, item: any) {
        item = event.target.checked; // Update item.is_locked with the new checkbox value
      }
    
      openAddModal(type: string, index: any = ''): void {
        let modalOptions: NgbModalOptions = {
          // backdrop: 'static',
          keyboard: false,
          size: 'lg'
        };
        let modalRef: any;
        
          
        if (type == "activity") {
          modalOptions = {
            // backdrop: 'static',
            keyboard: false,
            size: 'lg'
          };
          modalRef = this.mService.open(FindActivityComponent, modalOptions);
          //modalRef.componentInstance.item_listed = 2; //sales item
          modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
            // Check if warehouse with the same id already exists in selected_whse
            let closeFlag = false;

            // Check if the item already exists
            const itemExists = this.model.items.some(existingItem => existingItem.activity_id === item.id);

            if (!itemExists) {
              // Add the new item
              this.model.items[index] = {
                ...this.model.items[index],
                activity: item,
                activity_id: item.id,
                activity_name: item.name,
              };

              // Call addInput to handle additional actions
              this.addInput('');

              closeFlag = true; // Indicate that the modal can be closed
            } else {
              // Show a warning if the item already exists
              this.alertService.showAlert(
                "Warning!",
                `Item with Activity name: ${item.name} already exists.`,
                "warning"
              );
              return; // Stop further execution
            }

            // Close the modal if an item was successfully added
            if (closeFlag) {
              modalRef.close();
            }

            });
        
        }
        else if (type == "prepared_by" || type == "authorised_by") {
          const modalRef = this.mService.open(FindempComponent, modalOptions);
          modalRef.componentInstance.modalRef = modalRef;
          modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
            // Check if warehouse with the same id already exists in selected_whse
            //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
            if (type == "prepared_by") {
              this.model.preparedBy = item;
              this.model.prepared_by = item.id;
            }
            else if (type == "authorised_by") {
              this.model.authorisedBy = item;
              this.model.authorised_by = item.id;
            }
    
            // this.model.owner.name = item.last_name+' '+item.first_name;
            modalRef.close();
          });
        }
        
           
      }
     
      back() {
        this.router.navigateByUrl('maintenance/pm-checklist');
      }
    
      
    
      toggleOrderSelected(event: any, item: any) {
    
        this.model.order_details.forEach(warehouse => {
          warehouse.is_selected = false;
        });
        item.is_selected = true; // Update item.is_selected with the new checkbox value
    
      }
    
      onRightClick(event: MouseEvent, item: any, table_type: any, index: any): void {
        event.preventDefault();
        // console.log("right click")
        this.table_type = table_type;
        this.table_index = index;
        this.contextMenu.show(event, item, this.contextMenuOptions);
      }
    
      onMainRightClick(event: MouseEvent): void {
        event.preventDefault();
        //console.log("right click")
        this.contextMenu.show(event, '', this.contextMainMenuOptions);
      }
    
      private actionMap: { [key: string]: (item: any) => void } = {
        openRelationshipMap: (item) => this.openRelationshipMap(item),
        delete: (item) => this.delete(item),
        // Add more actions here
      };
    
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
    
            this.deleteItem(item, this.table_index, this.table_type);
    
    
            break;
    
          case 'openRelationshipMap':
            // Handle openRelationshipMap action
            this.modalService.openRelationshipMap("purchase_invoice", this.model.id, "purchase");
            break;
          // Add more cases as needed
        }
      }
    
      openRelationshipMap(item: any): void {
        this.modalService.openRelationshipMap("sales_invoice", this.model.id, "sales");
      }
    
      delete(item: any): void {
        // Handle delete action
        console.log('Delete action for item:', item);
      }
    
    
      deleteItem(item: any, index: number, table_type: any): void {
        this.alertService.showConfirm('Are you sure?', 'Do you want to delete this row?')
          .then((result) => {
            if (result.isConfirmed) {
    
              const item_id = item.id;
              let url_str: any;
              if (table_type == "pmchecklist") {
                url_str = 'pmchecklist/deleteItem/' + item_id;
                this.model.items.splice(index, 1);
              }
    
              if (item_id != "" && item_id != undefined) {
                this.apiService.get(url_str)
                  .subscribe(
                    data => {
                      const response = data;
                      if (response.status == 'success') {
                        this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
                      
                      }
                      else {
                        this.alertService.showAlert('Warning!', response.message, 'error');
                      }
                    }
                  );
              }
              else if (item_id == undefined) {
                this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
                 
              }
              // Ensure change detection picks up the change
              // this.model.items = [...this.model.items];
              // this.updateGrandTotal();
    
            } else if (result.isDismissed) {
              // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
            }
          });
    
    
    
    
      }
    
    
      findRecord() {
        this.title = "View Work In Progress";
        this.isReadOnly = false;
        this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'pmchecklist');
      }
    
      addNewRecord() {
    
        this.title = "Add Work In Progress";
        this.iconButtonService.addNewRecord('pmchecklist');
      }
    
      previousRecord() {
        this.title = "View Work In Progress";
        this.iconButtonService.previousRecord(this.findNo, 'pmchecklist');
      }
    
      nextRecord() {
        this.title = "View Work In Progress";
        this.iconButtonService.nextRecord(this.findNo, 'pmchecklist');
      }
    
      firstRecord() {
        this.title = "View Work In Progress";
        this.iconButtonService.firstRecord('pmchecklist');
      }
    
      async lastRecord() {
        this.title = "View Work In Progress";
        await this.iconButtonService.lastRecord(this.findNo, 'pmchecklist');
      }
    
      printRecord() {
        this.iconButtonService.printRecord(this.printContent, 'pmchecklist');
      }
    
      async duplicateRecord() {
        this.title = "Add Work In Progress";
        await this.iconButtonService.duplicateRecord('pmchecklist', this.model);
      }
    
      excelRecord() {
        this.iconButtonService.excelRecord(this.model, 'pmchecklist');
      }
    
      viewReport() {
        //this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
      }
    
      onEnterKeyPressed(event: Event) {
        this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'pmchecklist');
        
        this.model.items.push({
          id: '',
          item_id: '',
          item_no: '',
          quantity: '',
          unit_price: '',
          cog_distr_rule: '',
          discount: 0.0,
          distr_rule: '',
          tax_code: '',
          total: '',
          uom_code: '',
          remarks: '',
          cost_center_id: '',
          quotation_quantity: '',
        });
        this.isReadOnly = true;
      }
    
      ngOnDestroy() {
        this.model = null;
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
    
      //   deleteItem(item: any, index: number): void {
      //     this.alertService.showConfirm('Are you sure?', 'Do you want to delete this row')
      //       .then((result) => {
      //         if (result.isConfirmed) {
      //           const item_id = item.id;
      //           this.model.items.splice(index, 1);
      //           // Ensure change detection picks up the change
      //           this.model.items = [...this.model.items];
      //           this.updateGrandTotal();
      //           this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
      //         } else if (result.isDismissed) {
      //           // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
      //         }
      //       });
    
      // }
    
      get emptyRows() {
        const minRows = 7;
        const itemsLength = this.model.items.length;
        return Array.from({ length: Math.max(0, minRows - itemsLength) });
      }
    
    
    }
    
    