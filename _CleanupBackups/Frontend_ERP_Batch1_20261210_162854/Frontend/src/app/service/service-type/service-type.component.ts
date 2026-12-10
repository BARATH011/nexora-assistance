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
import { AddServiceTypeComponent } from './add-service-type/add-service-type.component';

@Component({
  selector: 'app-service-type',
  templateUrl: './service-type.component.html',
  styleUrls: ['./service-type.component.scss']
})
export class ServiceTypeComponent {

  rowBtnConfig = [

  ];
  
  tableHeaders = [
    { key: 'type_code', display: 'Type Code' },
    { key: 'service_type_name', display: 'Contract Type Name' },
    { key: 'status_display', display: 'Status' }, 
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
    status: 'All',
    currentPage: 1,
    totalPage: 1
  };
  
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
  ) { }

  ngOnInit() {
    this.configureButtons();
    
    // For masters, we typically don't need date filters
    this.getAll(); // Use GET instead of POST for initial load

  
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
        disabled: (item: any) => item.is_active !== 1 // Disable if inactive
      });
    }
    
    if (this.userPermissions?.is_view) {
      this.rowBtnConfig.push({
        name: 'View',
        class: 'btn-primary',
        onclick: (item: any) => this.viewItem(item),
      });
    }
  }

  /**
   * Get all Contract Types using GET request
   */
  getAll() {
    this.loadingService.show(); 
    this.apiService.get('service-type')
      .subscribe(
        (response: any) => {
          console.log('GET Response:', response);
          if (response && response.status === 'success') {
            
            console.log("resdata", response.data);
            
            this.dataList = response.data;
          } else {
            this.dataList = [];
          }
          this.loadingService.hide(); 
        },
        error => {
          console.error('GET Error:', error);
          this.dataList = [];
          this.loadingService.hide(); 
          this.toastr.error('Failed to load Contract Types', 'Error');
        }
      );
  }
  
  /**
   * Process data to add display fields
   */
  processData(data: any[]): any[] {
    if (!data || !Array.isArray(data)) {
      return [];
    }
    
    return data.map(item => ({
      ...item,
      // Add a display field for status
      status_display: item.is_active === 1 ? 'Active' : 'Inactive',
      // You can also add color coding if needed
      status_class: item.is_active === 1 ? 'badge badge-success' : 'badge badge-danger'
    }));
  }
  
  addNew() {
    const modalRef = this.modalService.showStaticModal('md', 'Add contract type', AddServiceTypeComponent);
    
    // Listen for modal close event
    modalRef.result.then(
      (result) => {
        console.log('Modal closed with result:', result);
        if (result && result.status === 'success') {
          this.getAll(); // Refresh the list
        }
      },
      (reason) => {
        console.log('Modal dismissed:', reason);
      }
    );
  }
  
editItem(item: any) {
  const modalRef = this.modalService.showStaticModal('md', 'Edit Contract Type', AddServiceTypeComponent);
  

  modalRef.componentInstance.itemId = { ...item }; 
  

  
  modalRef.result.then(
    (result) => {
      console.log('Modal closed with result:', result);
      if (result && result.status === 'success') {
        this.getAll(); 
      }
    },
    (reason) => {
      console.log('Modal dismissed:', reason);
    }
  );
}

  viewItem(item: any) {
    this.modalService.viewDocument('Contract Type', item.id);
  }

  /**
   * Handle filter changes from the datatable
   */
  onFilterChanged(filters: any): void {
    console.log('Filter changed:', filters);
    this.loadingService.show(); 
    
    // Use POST for filtered search
    this.apiService.post('service-type', filters)
      .subscribe(
        (response: any) => {
          console.log('POST Response:', response);
          if (response && response.status === 'success') {
            // Process the data to add status_display
            this.dataList = this.processData(response.data);
          } else {
            this.dataList = [];
          }
          this.loadingService.hide(); 
        },
        error => {
          console.error('POST Error:', error);
          this.dataList = [];
          this.loadingService.hide(); 
          this.toastr.error('Failed to filter Contract Types', 'Error');
        }
      );
  }

  /**
   * Toggle active/inactive status
   */
  toggleStatus(item: any) {
    const newStatus = item.is_active === 1 ? 0 : 1;
    const action = newStatus === 1 ? 'activate' : 'deactivate';
    const confirmMessage = `Are you sure you want to ${action} "${item.service_type_name}"?`;
    
    if (confirm(confirmMessage)) { // Simple confirm, replace with modal if needed
      this.loadingService.show();
      
      // Create update data
      const updateData = {
        type_code: item.type_code,
        service_type_name: item.service_type_name,
        is_active: newStatus
      };
      
      this.apiService.post('service-type/update/' + item.id, updateData)
        .subscribe(
          (response: any) => {
            if (response && response.status === 'success') {
              this.toastr.success(`Contract Type ${action}d successfully`, 'Success');
              this.getAll(); // Refresh the list
            } else {
              this.toastr.error(response?.message || `Failed to ${action} Contract Type`, 'Error');
            }
            this.loadingService.hide();
          },
          error => {
            console.error(error);
            this.toastr.error(`Error ${action}ing Contract Type`, 'Error');
            this.loadingService.hide();
          }
        );
    }
  }
}