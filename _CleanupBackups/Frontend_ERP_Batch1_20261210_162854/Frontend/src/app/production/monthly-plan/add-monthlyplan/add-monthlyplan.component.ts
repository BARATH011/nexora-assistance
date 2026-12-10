import { Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChild, ViewChildren, SimpleChanges } from '@angular/core';
  import { ActivatedRoute, Router } from '@angular/router';
  import { ApiService } from 'src/app/_services/api.service';
  import { ModalService } from 'src/app/_services/modal.service';
  import { NgForm } from '@angular/forms';
  import { ToastrService } from 'ngx-toastr';
  import { DattaConfig } from 'src/app/app-config';
  import { TabService } from 'src/app/_services/tab.service';
  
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
import { UserAccessService } from 'src/app/_services/user-access.service';
import { FindWoComponent } from '../../workorder/find-wo/find-wo.component';
import { AlertService } from 'src/app/_services/alert.service';
import { FindOpertaionComponent } from 'src/app/masters/operations/find-opertaion/find-opertaion.component';
  
@Component({
  selector: 'app-add-monthlyplan',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-monthlyplan.component.html',
  styleUrl: './add-monthlyplan.component.scss',
  providers: [DecimalPipe]
})
export class AddMonthlyplanComponent {
  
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
    
    
      @ViewChild('findNo', { static: false }) findNo!: ElementRef;
      @ViewChild('printContent', { static: false }) printContent!: ElementRef;
      isReadOnly: boolean = true;
      print_flg: boolean;
      private subscription: Subscription;
      price_list : any =[];
      bom_type_list : any = [
        {id:'Assembly', name:'Assembly'},
        {id:'Production', name:'Production'}
      ];
      fileUrl = DattaConfig.fileUrl;
      types = "sales_invoice";
      // title: any = "Add Bill of Materials";
      model: any = {
        status: 'Open',location_id:1,
        owner: { last_name: '', first_name: '' },
        items: [{
          id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
          discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
        }]
      };
      loading = false;
        is_disabled: boolean = false;
        today = new Date();
      returnUrl: string | undefined;
      month_list:any = [
        {id:1, name:"Jan"},
        {id:2, name:"Feb"},
        {id:3, name:"Mar"},
        {id:4, name:"Apr"},
        {id:5, name:"May"},
        {id:6, name:"Jun"},
        {id:7, name:"Jul"},
        {id:8, name:"Aug"},
        {id:9, name:"Sep"},
        {id:10, name:"Oct"},
        {id:11, name:"Nov"},
        {id:12, name:"Dec"},

      ]
      //@Output() dataList: any[];
      @Input() itemId: any = { id: '' };
     
 @Input() state: any;
  // @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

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
      payment_terms_list: any;
      current_date = new Date();
      id: any;
      contact_person_list: any;
      grandTotal: any;
      item_list: any;
      status_list: any = [
        { id: 1, name: 'Open' },
        { id: 2, name: 'Closed' }
      ];
      uom_group_list: any;
      cost_center_list: any;
      tax_group_list: any;
      warehouse_list: any;
      //iconButtonConfig: { name: string; action: string }[];

      public userPermissions: any = {};
  table_type: any;
  table_index: any;
    pagetitle: any;
      constructor(
        private route: ActivatedRoute,
        private router: Router,
        private modalService: ModalService,
        private apiService: ApiService,
        private parentComponent: WarehousesComponent,
        private toastr: ToastrService,
         private alertService: AlertService,
        private masterService: MasterdataService,
        private mService: NgbModal,
        private warehouseService: WarehouseService,
        private decimalPipe: DecimalPipe,
        private tabService: TabService,
        private contextMenuService: ContextmenuService,
        //  public activeModal: NgbActiveModal,
        private iconButtonService: IconButtonService,
        private userAccessService: UserAccessService,
      ) { }
    


  ngOnInit() {
    console.log("menuID", this.menuId);
    
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.pagetitle = this.userPermissions.title;

          if (!this.model.document_date) {

      const today = new Date();
      this.model.document_date = today.toISOString().split('T')[0];
    }

    this.initializeContextMenus();
    this.initializeSubscription();
    this.tabService.changeFormMenuType(this);
    this.fetchDropdownData();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] || changes['itemId'] == undefined) {
      this.handleItemIdChange();
    }
  }

  handleItemIdChange() {
    this.itemId ? this.setupEditMode(this.itemId) : this.setupAddMode();
  }

  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions('monthly_plan');
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions('monthly_plan');
  }

  initializeSubscription() {
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        this.is_disabled = this.model.status == "Closed";
        this.model.sub_total = this.formatNumber(this.model.sub_total);
        this.model.discount = this.formatNumber(this.model.discount);
        this.model.tax = this.formatNumber(this.model.tax);
        this.model.gross_amount = this.formatNumber(this.model.gross_amount);
        this.model.freight = this.formatNumber(this.model.freight);
        this.model.round_off = this.formatNumber(this.model.round_off);
        this.model.total = this.formatNumber(this.model.total);
      }
    });
  }

  fetchDropdownData() {
    this.getDropdownData();
    this.warehouseService.getLocationList().subscribe(dataList => {
      this.location_list = dataList;
    });
    this.warehouseService.getStateList().subscribe(dataList => {
      this.state_list = dataList;
    });
    this.warehouseService.getSalesempList().subscribe(dataList => {
      this.sales_emp_list = dataList;
    });
  }

  setupAddMode() {
    this.title = `Add ${this.pagetitle}`;
    this.btnName = "Save";
    this.getNextItem();
    this.status_list = ['Planned'];

    let document_date = this.current_date.toISOString().slice(0, 10);

    // this.model = {
    //   id: '',
    //   location_id: 1,
    //   status: 'Open',
    //   document_date: document_date,
    //   required_date: document_date,
      
    //   // prepared_by: this.login_user.id,
    //   // preparedBy: this.login_user || { last_name: '', first_name: '' },
    // };
  }

  setupEditMode(id: any) {
    this.title = `Edit Monthly Plan`;
    this.editMode = true;
    this.btnName = "Update";
    //  this.getNextItem()
    this.getItemData(id);
   
  }


    
      addInput(item: any) {
        const allItemsHaveIds = this.model.items.every(item => item.item_no != '');
        if (allItemsHaveIds) {
          this.model.items.push({
            id: '',
            item_no: '',
            quantity: '',
            unit_price: '',
            cog_distr_rule: '',
            discount: '',
            distr_rule: '',
            tax_code: '',
            total: '',
            uom_code: ''
          });
    
          // Update the grand total
          this.updateGrandTotal();
        }
      }
    
    
      onInputChange(event: any, index: number, field: string) {
        let val = event.target.value
        this.model.items[index][field] = val;
    
        console.log('items:', this.model.items);
        this.model.items[index].total = this.calculateTotal(this.model.items[index]);
        this.updateGrandTotal();
        if (field == "quantity") {
          let order_quantity = this.model.items[index]['order_quantity'];
          if (val >= order_quantity) {
            this.model.items[index]['order_status'] = 2;
          }
          else if (val < order_quantity) {
            this.model.items[index]['order_status'] = 1;
          }
        }

         const planQty = Number(this.model.items[index].plan_qty) || 0;


  const totalWeeks =
    (Number(this.model.items[index].week1_qty) || 0) +
    (Number(this.model.items[index].week2_qty) || 0) +
    (Number(this.model.items[index].week3_qty) || 0) +
    (Number(this.model.items[index].week4_qty) || 0) +
    (Number(this.model.items[index].week5_qty) || 0);

  if (totalWeeks > planQty && planQty > 0) {
 
    this.model.items[index][field] = 0;
    event.target.value = 0;

   
    this.alertService.showAlert(
      'Validation Error',
      'Sum of Week1–Week5 quantities should not exceed Plan Qty.',
      'warning'
    );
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
        this.model.items[index].total = this.calculateTotal(this.model.items[index]);
        this.updateGrandTotal();
      }
    
      calculateTotal(item: any): number {
        const quantity = parseFloat(item.quantity) || 0;
        const unit_price = parseFloat(item.unit_price) || 0;
        const discount = parseFloat(item.discount) || 0;
        const tax_rate = parseFloat(item.tax_rate) || 0;
        let sub_total_amount = (quantity * unit_price);
        const tax_amount = sub_total_amount * tax_rate / 100;
        item.tax_amount = tax_amount;
        let total_amount = sub_total_amount - discount;
        return total_amount;
      }
    
      updateGrandTotal(): void {
        let sub_total = this.model.items.reduce((sum, item) => {
          const itemTotal = parseFloat(item.total) || 0;
          console.log(`Item total: ${itemTotal}`);
          return sum + itemTotal;
        }, 0);
        console.log(this.model);
    
        let tax_amount = this.model.items.reduce((sum, item) => {
          const taxTotal = parseFloat(item.tax_amount) || 0;
          console.log(`Item total: ${taxTotal}`);
          return sum + taxTotal;
        }, 0);
    
    
        let round_off = parseFloat(this.model.round_off) || 0;
        let discount_percent = parseFloat(this.model.discount_percent) || 0;
        let discount = sub_total * (discount_percent / 100);
        let grandTotal = sub_total - discount + tax_amount - round_off;
        this.model.sub_total = this.formatNumber(sub_total);
        this.model.tax = this.formatNumber(tax_amount);
        this.model.discount = this.formatNumber(discount);
        this.model.total = this.formatNumber(grandTotal);
      }
    
      setNumberFormat(value: any, key: any): void {
        this.model[key] = this.formatNumber(value);
      }
    
      formatNumber(value: any): string {
    
        if (value !== null && value !== undefined) {
          return parseFloat(value).toFixed(2);
          // return this.decimalPipe.transform(value, '1.2-2'); // Formats the number to 2 decimal places
        }
        return '';
      }
    
      addOneMonth(date: Date): string {
        const d = new Date(date);
        d.setMonth(d.getMonth() + 1);
    
        // Handle year increment if month addition crosses year boundary
        if (d.getMonth() !== (date.getMonth() + 1) % 12) {
          d.setDate(0);
        }
    
        return d.toISOString().slice(0, 10);
      }
      // checkboxChanged(){
      //   var it = this.getSelectedItems()
      //   console.log(it);
      // }
    
      // isAtLeastOneSelected(): boolean {
      //   return Object.values(this.model.item_listed).some(value => value === true);
      // }
    
      // // To get all selected items in an array
      // getSelectedItems(): string[] {
      //   return Object.keys(this.model.item_listed).filter(key => this.model.item_listed[key] === true);
      // }
      send() { this.ngForm.onSubmit(undefined); }
      saveFormsubmit(f: NgForm) {
    
        let dataModel = this.model;
        console.log("dataModel:", dataModel)
        let itemId = dataModel.id;
    
    
        if (itemId == "" || itemId == undefined) {
          this.saveItem(dataModel);
        }
        else {
    
          this.updateItem(dataModel);
        }
    
    
      }
    
      getNextItem() {
        this.apiService.get('monthlyplan/getNextItem')
          .subscribe(
            data => {
              this.model.document_no = data.data;
            }
          );
      }
    
    getItemData(item_id: any) {
    this.apiService.get('monthlyplan/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.sub_total = this.formatNumber(this.model.sub_total);
          this.model.discount = this.formatNumber(this.model.discount);
          this.model.tax = this.formatNumber(this.model.tax);
          this.model.round_off = this.formatNumber(this.model.round_off);
          this.model.total = this.formatNumber(this.model.total);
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
              this.sales_emp_list = dataList?.sales_emp_list;
              this.payment_terms_list = dataList?.payment_terms_list;
              this.uom_group_list = dataList?.uom_group_list;
              this.location_list = dataList?.location_list;
              this.cost_center_list = dataList?.cost_center_list;
              this.item_list = dataList?.item_list;
              this.tax_group_list = dataList?.tax_group_list;
              this.warehouse_list = dataList?.warehouse_list;
            });
      }
    
      selectCountry(country_id: any) {
    
        for (var i = 0; i < this.country_list.length; i++) {
          if (this.country_list[i].id == country_id) {
            this.state_list = this.country_list[i]?.state_list;
    
          }
        }
      }
    
      saveItem(model: any) {
    
        this.apiService.post('monthlyplan/add', model)
          .subscribe(
            data => {
              if (data.status == "success") {
                this.toastr.success(data.message, 'Success');
                this.masterService.setDataList(data.data);
                this.back();
                //this.modalService.close();
                // this.activeModal.close();
              }
              else {
                this.toastr.success(data.message, 'Error');
              }
            });
    
      }
    
      updateItem(model: any) {
    
        let itemId = model.id;
        this.apiService.post('monthlyplan/update/' + itemId, model)
          .subscribe(
            data => {
              if (data.status == "success") {
                this.toastr.success(data.message, 'Success');
                this.masterService.setDataList(data.data);
                this.back();
                //this.modalService.close();
                // this.activeModal.close();
              } else {
                this.toastr.success(data.message, 'Error');
              }
            });
      }

      toggleSelected(event: any, item: any) {
        if (item.process_id != "") {
          this.model.items.forEach(warehouse => {
            warehouse.is_selected = false;
          });
          item.is_selected = true; // Update item.is_selected with the new checkbox value
        }
      }
    
      toggleSearchIcon(active: boolean) {
        this.searchIconActive = active;
      }
    
      toggleLock(event: any, item: any) {
        item = event.target.checked; // Update item.is_locked with the new checkbox value
      }

  
        getWOItemData(wo_id: any, operation_id: any) {
    //alert(wo_id)
    // alert(operation_id)
    //alert(wo_id)


    this.apiService.get('workorder/getByWorkorderId_new/' + wo_id + '/' + operation_id)
      .subscribe(
        data => {

          this.model.items = data.data.items;
          this.model.routings = data.data.routings;


          //this.model.routings = data.data;
          // this.model.routings = data.data;
          // this.model.sub_total = this.formatNumber(this.model.sub_total);
          // this.model.discount = this.formatNumber(this.model.discount);
          // this.model.tax = this.formatNumber(this.model.tax);
          // this.model.round_off = this.formatNumber(this.model.round_off);
          // this.model.total = this.formatNumber(this.model.total);
          // this.updateTotal();
          // this.model.items.push({
          //   id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
          //   discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
          // });
        }
      );
  }

    onIndentTypeChange(value: string, wo_id?: number): void {
    //alert(`Called with ID: ${wo_id}`);
    console.log("onIndentTypeChange triggered with ID:", wo_id);

    if (value === "Work Order" && wo_id) {



      this.apiService.post('workorder/getItemDetails', { wo_id })
        .subscribe(
          (response: any) => {
            if (response && response.data) {
              this.model.items = []; // clear old items if needed
              this.model.items = [...response.data];
              console.log('Items updated in model:', this.model.items);
            }
          },
          error => {
            console.error('Error fetching items:', error);
          }
        );
    } else {
      this.model.items = [];
    }
  }
    
      openAddModal(type: string, index: any = ''): void {
        let modalOptions: NgbModalOptions = {
          // backdrop: 'static',
          keyboard: false,
          size: 'lg'
        };
        let modalRef: any;
        if (type == "product") {
          const modalRef = this.mService.open(FinditemComponent, modalOptions);
          modalRef.componentInstance.modalRef = modalRef;
          modalRef.componentInstance.item_listed = 2; //sales item
          modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
            // Check if warehouse with the same id already exists in selected_whse
            //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
            this.model.product = item;
            this.model.product_id = item.id;
            this.model.description = item.name;
            // this.contact_person_list = item.contactPersons;
            // console.log('contact_person_list:', this.contact_person_list);
            this.setDefaultContactPerson();
            modalRef.close();
          });
        }
        else if (type == "payment_terms") {
          const modalRef = this.mService.open(AddpaytermsComponent, modalOptions);
          modalRef.componentInstance.modalRef = modalRef;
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
          modalRef = this.mService.open(SalesempComponent, modalOptions);
        }
        else if (type == "items") {
          modalOptions = {
            // backdrop: 'static',
            keyboard: false,
            size: 'lg'
          };
          modalRef = this.mService.open(FinditemComponent, modalOptions);
          modalRef.componentInstance.item_listed = 2; //sales item
          modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
            // Check if warehouse with the same id already exists in selected_whse
            //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
            this.model.items[index].item_no = item.item_no;
            this.model.items[index].item_id = item.id;
            this.model.items[index].name = item.name;
            this.model.items[index].quantity = 1;
            this.model.items[index].unit_price = item.unit_price;
            this.model.items[index].tax_code = item.s_tax_group_id;
            this.model.items[index].discount = 0.00;
            this.model.items[index].item_no = item.item_no;
            this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    
            this.updateGrandTotal();
    
            this.addInput('');
    
            modalRef.close();
          });
        }
        else if (type == "orders") {
          modalRef = this.mService.open('FindorderComponent', modalOptions);
          modalRef.componentInstance.customer_id = this.model.customer_id;
          modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
            // this.model = item;
            // this.model.remarks = "Copy from Enquiry item";
            this.getFindItemData(item, 'orders')
          });
        }
        else if (type == "delivery") {
          modalRef = this.mService.open('FinddeliveryComponent', modalOptions);
          modalRef.componentInstance.customer_id = this.model.customer_id;
          modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
            // this.model = item;
            // this.model.remarks = "Copy from Enquiry item";
            this.getFindItemData(item, 'delivery')
          });
        }
        else if (type == "freight_charges") {
          console.log("this.model.freight_charges:", this.model.freight_charges)
          modalRef = this.mService.open(FreightChargesComponent, modalOptions);
          modalRef.componentInstance.freight_charges = this.model.freight_charges || [];
          modalRef.componentInstance.freightCharges.subscribe((item: any) => {
            console.log('freight charges:', item);
            this.model.freight_charges = item;
    
            let freight_amount = this.model.freight_charges.reduce((sum, item) => {
              const itemTotal = parseFloat(item.net_amount) || 0;
              console.log(`Item total: ${itemTotal}`);
              return sum + itemTotal;
            }, 0);
    
            this.model.freight = freight_amount;
            this.updateGrandTotal();
          });
        }
        else if (type == "payment_means") {
          modalRef = this.mService.open(PaymentMeansComponent, modalOptions);
          modalRef.componentInstance.overall_amount = this.model.total;
          modalRef.componentInstance.payment_means = this.model.payment_means || {};
          modalRef.componentInstance.paymentMeans.subscribe((item: any) => {
            console.log('paymentMeans:', item);
            this.model.payment_means = item;
            this.model.applied_amount = item.paid_amount;
            this.updateGrandTotal();
          });
        }

         else if (type == "last_modified_by" || type == "engg" || type == "prepared_by") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        if (type == "prepared_by") {
          this.model.preparedBy = item;
          this.model.prepared_by = item.id;
        }
          else if (type == "engg" && index !== undefined) {
      // Assign directly into the row
      this.model.items[index].engg_code = item.emp_code;   
      this.model.items[index].engg_name = item.name;   
      this.model.items[index].engg_id = item.id;      
    }
        else if (type == "last_modified_by") {
          this.model.last_modifiedBy = item;
          this.model.last_modified_by = item.id;
        }
        // this.model.owner.name = item.last_name+' '+item.first_name;
        modalRef.close();
      });
    } 
         else if (type == "work_order") {
              modalOptions = {
                keyboard: false,
                size: 'xl'
              };
              const modalRef = this.mService.open(FindWoComponent, modalOptions);
              modalRef.componentInstance.modalRef = modalRef;
              modalRef.componentInstance.type = "released_only_wo";
        
              const getOppID = this.model.operation_id;
              let passoppID: string;
              //alert(getOppID)
              if (getOppID == "" || getOppID == undefined) {
                passoppID = '0';
              } else {
                passoppID = this.model.operation_id;
              }
              modalRef.componentInstance.item_listed = 'Released';//
              modalRef.componentInstance.opp_id = passoppID;//this.model.operation_id;
        
              //alert(getOppID)
        
        
              modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
                console.log("Work Order Selected from Modal:", item);
        
                this.apiService.post('workorder/getByWorkOrderIndentDetails/', item).subscribe(res => {
                  console.log('BOM API response:', res);
                  if (res.status === 'success') {
                    this.model.items = res.data.map((itemData: any, index: number) => ({
                    
                      wo_item_code: itemData.WO_Item_code,
                   
                      wo_item: itemData.WO_Item,
                      wo_no: itemData.WO_NO,
                      wo_line_id: itemData.wo_line_id,
                      wo_id: itemData.WO_ID,
                      process_id: itemData.Operation_Code,
                      process_name: itemData.Operation_Name,
                      item_no: itemData.Item_Code,
                      item_id: itemData.item_id,
                      item_name: itemData.Item_Name,
                      base_qty: itemData.Planned_Qty,
                      wo_qty: itemData.Balance_qty,
                      plan_qty: itemData.Balance_qty,
        
                      sequence_no: '', 
                      uom_code: item.uom_code,
                      warehouse_code: '', 
                      issue_warehouse: 0, 
              
          
                      operation_qty: itemData.wo_qty,
                     
                    }));
                  }
                });
        
                this.model.workorder = item;
                this.model.wo_id = item.id;
        
                let document_date = item.document_date?.slice(0, 10);
                this.model.wo_date = document_date;
        
                // this.getWOItemData(item.id);
        
                modalRef.close();
        
                // Ensure item.id exists
                if (item?.id) {
                  this.onIndentTypeChange('Work Order', item.id);
                } else {
                  console.warn('No work order ID found');
                }
              });
        
        
            }

               else if (type == "operations") {
                  modalOptions = {
                    keyboard: false,
                    size: 'lg'
                  };
            
                  modalRef = this.mService.open(FindOpertaionComponent, modalOptions);
                  modalRef.componentInstance.item_listed = '';
            
                  modalRef.componentInstance.selectedWarehouse.subscribe(async (item: any) => {
                    let close_flg = 0;
                    this.model.operation_id = item.id;
                    this.model.operations_description = item.item_name;
                    console.log("selectedoperation",item);
                    
          
                    if (close_flg == 1) {
                      modalRef.close();
                    }
                  });
                }
        // else if(type =="emp_status")
        // {
        //   modalRef = this.mService.open(EmpstatusComponent, modalOptions);
        // }
    
        //  modalRef.componentInstance.modalRef = modalRef;
      }
      openAddLocationeModal(): void {
        const modalOptions: NgbModalOptions = {
          // backdrop: 'static',
          keyboard: false
        };
    
        const modalRef = this.mService.open(LocationComponent, modalOptions);
        modalRef.componentInstance.modalRef = modalRef;
      }
      openAddStatesModal(country_id: any): void {
        const modalOptions: NgbModalOptions = {
          backdrop: 'static',
          keyboard: false
        };
    
        const modalRef = this.mService.open(StatesComponent, modalOptions);
        modalRef.componentInstance.modalRef = modalRef;
        modalRef.componentInstance.country_id = country_id;
    
      }
      setDefaultContactPerson(): void {
        const defaultContact = this.model.customer.contactPersons.find((person: any) => person.is_default === 1);
        if (defaultContact) {
          this.model.contact_person_id = defaultContact.id;
        }
      }
      back() {
        this.tabService.back('productions/monthly-plan', this.tabId);
       // this.router.navigateByUrl('productions/monthly-plan');
      }
    
      getFindItemData(item_id: any, type: any) {
        let url = "";
        if (type == "enquiry") {
          url = 'salesenquiry';
        }
        else if (type == "quotation") {
          url = 'salesquotation';
        }
        else if (type == "orders") {
          url = 'salesorder';
        }
        else if (type == "delivery") {
          url = 'salesdelivery';
        }
    
        this.apiService.post(url, item_id)
          .subscribe(
            data => {
              let res = data.data;
              let id = res.id;
              console.log("res:", res);
              delete res.id;
              if (type == "enquiry") {
                delete res.enquiry_no;
                delete res.enquiry_date;
              }
              else if (type == "quotation") {
                delete res.quotaion_no;
                delete res.quotaion_date;
              }
    
    
              //   this.model = { ...this.model, ...res };
              this.model.items = res;
              this.model.items.forEach(item => {
                item.base_type = "Delivery";
                item.base_id = item.delivery_id;
                item.base_line_id = item.id;
                item.id = '';
                item.quantity = 1;
              });
              //this.model.items.forEach(item =>  item.quantity = 1);
              this.model.remarks = "Based on Sales " + type + " " + item_id + ".\n";
              this.model.items.push({
                id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
                discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', cost_center_id: '', order_quantity: ''
              });
              console.log("Final items:", this.model);
            }
          );
      }
    
    
    
      getUOMName(uom_code: any): string {
        const uom = this.uom_group_list.find(uom => uom.id == uom_code);
        return uom ? uom.name : '';
      }
    
      getItemName(item_id: any): string {
        const uom = this.item_list.find(item => item.id == item_id);
        return uom ? uom.name : '';
      }
      getStatus(status: any): string {
    
        const uom = this.status_list.find(item => item.id == status);
        return uom ? uom.name : '';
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
    
        const action = this.actionMap[option.action];
        if (action) {
          action(item);
        } else {
          console.error(`Action '${option.action}' is not defined in the action map`);
        }
      }
    
      openRelationshipMap(item: any): void {
        this.modalService.openRelationshipMap("sales_invoice", this.model.id, "sales");
      }
    
      delete(item: any): void {
        // Handle delete action
        console.log('Delete action for item:', item);
      }
    
    
    
      findRecord() {
        this.title = "View Sales Invoice";
        this.isReadOnly = false;
        this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'salesinvoice');
      }
    
      addNewRecord() {
    
        this.title = "Add Sales Invoice";
        this.iconButtonService.addNewRecord('salesinvoice');
      }
    
      previousRecord() {
        this.title = "View Sales Invoice";
        this.iconButtonService.previousRecord(this.findNo, 'salesinvoice');
      }
    
      nextRecord() {
        this.title = "View Sales Invoice";
        this.iconButtonService.nextRecord(this.findNo, 'salesinvoice');
      }
    
      firstRecord() {
        this.title = "View Sales Invoice";
        this.iconButtonService.firstRecord('salesinvoice');
      }
    
      async lastRecord() {
        this.title = "View Sales Invoice";
        await this.iconButtonService.lastRecord(this.findNo, 'salesinvoice');
      }
    
      printRecord() {
        this.iconButtonService.printRecord(this.printContent, 'salesinvoice');
      }
    
      async duplicateRecord() {
        this.title = "Add Sales Invoice";
        await this.iconButtonService.duplicateRecord('salesinvoice', this.model);
      }
    
      excelRecord() {
        this.iconButtonService.excelRecord(this.model, 'salesinvoice');
      }
    
      viewReport() {
        this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
      }
    
      onEnterKeyPressed(event: Event) {
        this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'salesinvoice');
        this.model.sub_total = this.formatNumber(this.model.sub_total);
        this.model.discount = this.formatNumber(this.model.discount);
        this.model.tax = this.formatNumber(this.model.tax);
        this.model.round_off = this.formatNumber(this.model.round_off);
        this.model.total = this.formatNumber(this.model.total);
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
    }
    
    