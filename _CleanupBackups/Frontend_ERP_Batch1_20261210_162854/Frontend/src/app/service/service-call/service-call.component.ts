import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { LoadingService } from 'src/app/_services/loading.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { AddServiceCallComponent } from './add-service-call/add-service-call.component';
import { SpareItemsModalComponent } from './spare-items-modal/spare-items-modal.component'; 

@Component({
  selector: 'app-service-call',
  templateUrl: './service-call.component.html',
  styleUrls: ['./service-call.component.scss']
})
export class ServiceCallComponent {

  rowBtnConfig = [
    // Add button configurations as needed
  ];
  currentUser: any = {};
  
  tableHeaders = [
    { key: 'customer_name', display: 'Customer Name' },
    { key: 'service_call_num', display: 'Service Call Num' },
    { key: 'call_type', display: 'Call Type' },
    { key: 'status', display: 'Status' },
    // { key: 'call_date', display: 'Call Date', format: 'dateFormat' },
  ];

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  
  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;
  
  filter: any = {
    search_based_on: '',
    search: '',
    startDate: '',
    endDate: '',
    status: 'All',
    currentPage: 1,
    totalPage: 1
  };
  spareListPageAccess: boolean = false;
  
  current_date: any;
  public userPermissions: any = {};
  public buttonConfig: any = {};

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private mService: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private userAccessService: UserAccessService,
    private tabService: TabService,
    private masterService: MasterdataService,
    private loadingService: LoadingService,
    private iconButtonService: IconButtonService,
  ) { 
    this.currentUser = this.tabService.getUserDetails();
    // this.getMenuSortingAccess();
  }

  ngOnInit() {
    this.getMenuSortingAccess();
    // this.configureButtons();
    
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    
    this.onFilterChanged(this.filter);

    // Subscribe to master data if needed
    // this.masterService.getServiceCallDataList().subscribe(dataList => {
    //   this.dataList = dataList;
    // });
  }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);

    // Configure the Add New button
    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew(),
      };
    }
    
    // Configure row actions
    if (this.userPermissions?.is_edit) {
      this.rowBtnConfig.push({
        name: 'Edit',
        class: 'btn-primary',
        onclick: (item: any) => this.editItem(item),
        disabled: (item: any) => item.status !== 'Open' && item.status !== 'Pending' // Adjust condition as needed
      });
    }
    
    if (this.userPermissions?.is_view) {
      this.rowBtnConfig.push({
        name: 'View',
        class: 'btn-primary',
        onclick: (item: any) => this.viewItem(item),
      });
      
      
        this.rowBtnConfig.push({
          name: 'Download',
          class: 'btn-primary',
          onclick: (item: any) => this.downloadItem(item),
        });
      }
    
    if(this.spareListPageAccess) {
      this.rowBtnConfig.push({
      name: 'Spare',
      class: 'btn-primary',
      onclick: (item: any) => this.openSpareItemsModal(item),
      // Optional: disable if no spare items or if status is closed
      disabled: (item: any) => item.status === 'Closed'
    });
  }
  }
  openSpareItemsForServiceCall(serviceCall: any) {
    console.log('Opening spare items for service call:', serviceCall);
    // Get the first equipment item or allow user to select
    if (!serviceCall.equipment_info || serviceCall.equipment_info.length === 0) {
      this.toastr.warning('No equipment found for this service call', 'Warning');
      return;
    }

    // If there are multiple equipment items, let user choose
    if (serviceCall.equipment_info.length > 1) {
      this.showEquipmentSelectionModal(serviceCall);
    } else {
      // Open spare items modal for the single equipment
      // this.openSpareItemsModal(serviceCall, serviceCall.equipment_info[0], 0);
      this.openSpareItemsModal(serviceCall);
    }
  }

  private showEquipmentSelectionModal(serviceCall: any) {
    console.log('Showing equipment selection modal for service call:', serviceCall);
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'md' };
    // Create a simple selection modal (you can create a separate component for this)
    // For now, let's use a simple approach - open with first equipment
    // You might want to create a proper selection dialog
    // this.openSpareItemsModal(serviceCall, serviceCall.equipment_info[0], 0);
  }

private openSpareItemsModal(serviceCall: any) {
  const modalOptions: NgbModalOptions = { keyboard: false, size: 'xl' };
  const modalRef = this.mService.open(SpareItemsModalComponent, modalOptions);

  modalRef.componentInstance.modalRef = modalRef;
  modalRef.componentInstance.serviceCallId = serviceCall.id;

  modalRef.componentInstance.spareItemsSaved.subscribe((result: any) => {
    // Modal already saved spares server-side; just refresh the list
    this.onFilterChanged(this.filter);
    modalRef.close();
  });
}

  private updateServiceCallSpareItems(serviceCallId: number, spareData: any) {
    this.loadingService.show();
    
    const payload = {
      service_call_id: serviceCallId,
      equipment_index: spareData.index,
      spare_rows: spareData.spare_rows,
      motor_total: spareData.motor_total,
      other_total: spareData.other_total
    };
    
    this.apiService.post(`service-call/${serviceCallId}/update-spare-items`, payload).subscribe({
      next: (response) => {
        if (response.status === 'success') {
          this.toastr.success('Spare items updated successfully', 'Success');
          // Refresh the data list
          this.onFilterChanged(this.filter);
        } else {
          this.toastr.error(response.message || 'Failed to update spare items', 'Error');
        }
        this.loadingService.hide();
      },
      error: (error) => {
        console.error('Error updating spare items:', error);
        this.toastr.error('Failed to update spare items', 'Error');
        this.loadingService.hide();
      }
    });
  }
  getAll() {
    this.loadingService.show(); 
    this.apiService.get('service-call')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide(); 
        },
        error => {
          console.error(error);
          this.loadingService.hide(); 
        }
      );
  }
  
  addNew() {
    this.tabService.changeMenuType("Add " + this.title, AddServiceCallComponent, 'service/service-call/add', 0, this.menuId);
  }
  
  editItem(item: any) {
    this.tabService.changeMenuType("Edit " + this.title, AddServiceCallComponent, 'service/service-call/edit/' + item.id, item.id, this.menuId);
  }

   viewItem(item: any) {
    const modalOptions: NgbModalOptions = {
      size: 'xl', backdrop: 'static', keyboard: false, windowClass: 'pms-modal',
    };
    const modalRef = this.mService.open(AddServiceCallComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.viewMode = true;
    modalRef.componentInstance.itemId = item.id;
    modalRef.componentInstance.title = 'View CSR';
    modalRef.componentInstance.menuId = this.menuId;
  }

  downloadItem(item: any) {
    this.iconButtonService.downloadPdf(item, 'service_call');
  }

  onFilterChanged(filters: any): void {
    this.loadingService.show(); 
    this.apiService.post('service-call/search', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide(); 
        },
        error => {
          console.error(error);
          this.loadingService.hide(); 
        }
      );
  }

   getMenuSortingAccess() {
   const userId = this.currentUser?.id;

    if (!userId) {
      this.spareListPageAccess = false;
       this.configureButtons();
      return;
    }

    this.apiService.get(
      'usersmenuaccess/menuSortingAccess/' + userId
    ).subscribe(
      (data: any) => {
        this.spareListPageAccess =
          data?.data?.spare_list_access === true ||
          data?.data?.spare_list_access === 1;
           this.configureButtons();
      },
      error => {
        console.error('Error fetching Menu Sorting Order access', error);
        this.spareListPageAccess = false;
         this.configureButtons();
      }
    );
  }

  // Add any additional methods specific to Service Call
}