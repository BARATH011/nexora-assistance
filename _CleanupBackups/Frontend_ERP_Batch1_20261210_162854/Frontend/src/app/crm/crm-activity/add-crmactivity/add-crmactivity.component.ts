import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';

import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindbppComponent } from 'src/app/masters/bpproject/findbpp/findbpp.component';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { SalesempComponent } from 'src/app/masters/salesemp/salesemp.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
@Component({
  selector: 'app-add-crmactivity',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-crmactivity.component.html',
  styleUrl: './add-crmactivity.component.scss'
})
export class AddCrmactivityComponent {
 


  // title: any = "Add Activity";
 model: any = {

  activity_type: '',
  document_no: '',
  type: '',
  subject: '',
  
 
  bp_code_id: '',
  bp_code: '',
  bp_name: '',
  contact_person: '',
  telephone: '',
 
  assigned_to_id: '',
  assigned_to_name: '',
  assigned_by_id: '',
  assigned_by_name: '',

  general: [{
    remarks: '',
    start_time: '',
    end_time: '',
    priority: '',
    meeting_location: '',
    recurrence: '',
    remainder: ''
  }],
  

  linked_document: [{
    link_draft: false,
    document_type: '',
    source_object_type: '',
    document_number: '',
    source_object_no: '',
    show_bp_documents: false,
    previous_activity_location: ''
  }],
  

  content: [{
    
  }],
  
  // Status
  is_active: 1,
  

  attachments_list: [{
    id: '',
    file_name: '',
    file_path: '',
    file_size: '',
    uploaded_at: '',
    uploaded_by: ''
  }]
};
  loading = false;
  returnUrl: string | undefined;
  @Input() branchList: any[];
  @Input() itemId: any = { id: "", base_uom_id: "", base_uom_name:'' ,additional_uom_id:'', additional_uom_name:'' ,conversion_factor:'', round_up:0, is_active: 1 };
  //@Output() saveItem = new EventEmitter<any>();
  //@Output() updateItem = new EventEmitter<any>();
   @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @Input() state: any;
  // @Input() itemId: any = { id: '' };
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  branchComonent: any;
  btnName: string;
  @ViewChild('f') ngForm: NgForm;
  uom_groups_list: any = [];
  // private menuId = 2172; 
  public userPermissions: any = {};
  editMode:boolean = false;
  types = "crm_activity";
  searchIconActiveBpCode = false;
searchIconActiveBpName = false;
  // priority_list: { id: string; name: string; }[];
     priority_list = [
      { id: 'high', name: 'High' },
      { id: 'medium', name: 'Medium' },
      { id: 'low', name: 'Low' }
    ];
  recurrence_list: { id: string; name: string; }[];
  remainder_list: { id: string; name: string; }[];
  location_list: any[];
  sales_emp_list: any;
  state_list: any[];
  contact_person_list: any;

  searchIconActiveAssignedTo = false;
searchIconActiveAssignedBy = false;
  statuses: { id: string; name: string; }[];
  subjects: { id: string; name: string; }[];
  activityTypes: { id: string; name: string; }[];
  documentTypes: { id: string; name: string; }[];
  
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
        private mService: NgbModal,
    private apiService: ApiService,
      private userAccessService: UserAccessService,
       private warehouseService: WarehouseService,
    private toastr: ToastrService,
    private masterService: MasterdataService
  ) { }

  // ngOnInit() {
    
  //   this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
  //    this.fetchDropdownData()
  
  //   let title = this.title;
  //   console.log("branchId:", this.itemId);
  //   if (this.itemId?.id == "") {
  //     this.title = "Add "+title;
  //     this.btnName = "Save";
      
  //   }
  //   else {
  //     this.title = "Edit "+title;
  //     this.btnName = "Update";
  //   }
  //   this.model = this.itemId;
  //   // this.getDropdownData()
   

  // }

    ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    
   
    this.fetchDropdownData().then(() => {
   
      if (this.itemId?.id) {
        this.title = "Edit " + "activity";
        this.btnName = "Update";
        this.getItemData(this.itemId.id);
      } else {
        this.title = "Add " + "activity";
        this.btnName = "Save";
        // this.initializeNewRecord();
      }
    }).catch(error => {
      console.error('Error loading dropdown data:', error);
   
      this.initializeComponent();
    });
  }
  send() { this.ngForm.onSubmit(undefined); }
  // saveBranchFormsubmit(f: NgForm) {
  //   let dataModel = this.model;
  //   console.log("dataModel:", dataModel)
  //     console.log("this.model.id:", this.model.id)
  //   let itemId = this.model.id;
  //   if (itemId == "") {
  //     this.saveItem(dataModel);
  //   }
  //   else {

  //     this.updateItem(dataModel);
  //   }


  // }

   saveBranchFormsubmit(f: NgForm) {
    if (f.valid) {
 
      const payload = {
        ...this.model,
        // uom_id: this.model.uom_id ? parseInt(this.model.uom_id) : null
      };
      
      if (payload.id) {
        this.updateItem(payload);
      } else {
        this.saveItem(payload);
      }
    }
  }



async fetchDropdownData(): Promise<void> {

  
  this.apiService.get('common/getDropdownData')
    .subscribe(
      data => {
        var dataList = data.data;
        this.uom_groups_list = dataList?.uom_group_list || [];
        this.location_list = dataList?.location_list || [];
        this.sales_emp_list = dataList?.sales_emp_list || [];
        
        console.log('Dropdown data loaded from API');
      },
      error => {
        console.error('Error fetching dropdown data:', error);
   
        this.uom_groups_list = [];
        this.location_list = [];
        this.sales_emp_list = [];
      }
    );
  
 this.recurrence_list = [
    { id: 'daily', name: 'Daily' },
    { id: 'weekly', name: 'Weekly' },
    { id: 'monthly', name: 'Monthly' },
    { id: 'yearly', name: 'Yearly' },
    { id: 'none', name: 'None' }
  ];
  
  this.remainder_list = [
    { id: '15min', name: '15 minutes before' },
    { id: '30min', name: '30 minutes before' },
    { id: '1hour', name: '1 hour before' },
    { id: '2hours', name: '2 hours before' },
    { id: '1day', name: '1 day before' },
    { id: 'none', name: 'No remainder' }
  ];

  this.activityTypes = [
  { id: 'meeting', name: 'Meeting' },
  { id: 'call', name: 'Phone Call' },
  { id: 'email', name: 'Email' },
  { id: 'task', name: 'Task' },
  { id: 'event', name: 'Event' }
];

this.subjects = [
  { id: 'product_demo', name: 'Product Demonstration' },
  { id: 'contract_review', name: 'Contract Review' },
  { id: 'support_issue', name: 'Support Issue' },
  { id: 'sales_presentation', name: 'Sales Presentation' },
  { id: 'customer_feedback', name: 'Customer Feedback' }
];

this.documentTypes = [
  { id: 'invoice', name: 'Invoice' },
  { id: 'quotation', name: 'Quotation' },
  { id: 'purchase_order', name: 'Purchase Order' },
  { id: 'sales_order', name: 'Sales Order' },
  { id: 'delivery_note', name: 'Delivery Note' },
  { id: 'payment_receipt', name: 'Payment Receipt' },
  { id: 'contract', name: 'Contract' },
  { id: 'proposal', name: 'Proposal' }
];


  
  
  this.warehouseService.getStateList().subscribe(dataList => this.state_list = dataList);
  this.warehouseService.getSalesempList().subscribe(dataList => this.sales_emp_list = dataList);
}


 getDropdownData() {
  console.log('Fetching dropdown data...'); 
  this.apiService.get('common/getDropdownData')
    .subscribe(
      data => {
        console.log('API Response:', data); 
        var dataList = data.data;
        this.uom_groups_list = dataList?.uom_group_list || [];
        this.location_list = dataList?.location_list || [];
        this.sales_emp_list = dataList?.sales_emp_list || [];
        
        console.log('Parsed data:', { 
          uomGroups: this.uom_groups_list,
          locations: this.location_list,
          salesEmps: this.sales_emp_list
        });

        if (this.location_list.length === 0) {
          console.log('No locations from API, fetching from warehouse service...'); 
          this.warehouseService.getLocationList().subscribe(locations => {
            console.log('Warehouse locations:', locations);
            this.location_list = locations;
          });
        }
      },
      error => {
        console.error('Error fetching dropdown data:', error);
        this.warehouseService.getLocationList().subscribe(locations => {
          this.location_list = locations;
        });
      }
    );
}

 getItemData(id: string) {
    this.loading = true;
    this.apiService.get('crmactivity/get/' + id)
      .subscribe({
        next: (data) => {
          if (data.status === "success") {
            this.model = { ...this.model, ...data.data };
          } else {
            this.toastr.error(data.message, 'Error');
          }
          this.loading = false;
        },
        error: (error) => {
          this.toastr.error('Failed to load activity data', 'Error');
          this.loading = false;
        }
      });
  }

  initializeComponent() {
  
    if (this.itemId?.id) {
      this.title = "Edit " + this.title;
      this.btnName = "Update";
    } else {
      this.title = "Add " + this.title;
      this.btnName = "Save";
      // this.initializeNewRecord();
    }
  }


  saveItem(model: any) {

    this.apiService.post('crmactivity/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setUomConvertDataList(data.data);
            this.modalService.close();
          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('crmactivity/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setUomConvertDataList(data.data);
            this.modalService.close();

          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }

  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
    console.log('Updated Attachments List:', this.model.attachments_list);
  }

  toggleSearchIcon(active: boolean, field: string): void {
  if (field === 'bp_code') {
    this.searchIconActiveBpCode = active;
  } else if (field === 'bp_name') {
    this.searchIconActiveBpName = active;
  } else if (field === 'assigned_to') {
    this.searchIconActiveAssignedTo = active;
  } else if (field === 'assigned_by') {
    this.searchIconActiveAssignedBy = active;
  }
}

  onKeyDown(event: KeyboardEvent, type: string): void {
  if (event.key === 'Enter') {
    event.preventDefault();
    this.openAddModal(type);
  }
}

  openAddModal(type: string): void {
  let modalOptions: NgbModalOptions = {
    keyboard: false,
    size: 'lg'
  };
  
  if (type === 'bp') {
    const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.partner_type = "supplier_vendor"; 
    
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
  console.log("itembp", item);
  
      this.model.bp_code_id = item.id;
      this.model.bp_code = item.code;
      this.model.bp_name = item.name;
      
      // You might want to set other related fields as well
      // this.model.contact_person_id = item.primary_contact_id;
      // this.model.telephone = item.phone;

    
      // this.model.telephone = item.telephone || item.mobile;
      

      this.contact_person_list = item.contactPersons || [];
      
  
      const defaultContact = item.contactPersons?.find((cp: any) => cp.is_default === 1);
      if (defaultContact) {
        this.model.contact_person = defaultContact.id;

        this.model.contact_person_name = defaultContact.name;
      }
      
      modalRef.close();
    });
  }
    else if (type === 'assigned_to' || type === 'assigned_by') {
    modalOptions = {
      keyboard: false,
      size: 'xl'
    };
    
    const modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      if (type === 'assigned_to') {
        this.model.assigned_to_id = item.id;
        this.model.assigned_to_name = item.name || `${item.first_name} ${item.last_name}`;
      } else if (type === 'assigned_by') {
        this.model.assigned_by_id = item.id;
        this.model.assigned_by_name = item.name || `${item.first_name} ${item.last_name}`;
      }
      
      modalRef.close();
    });
  }
}


}
