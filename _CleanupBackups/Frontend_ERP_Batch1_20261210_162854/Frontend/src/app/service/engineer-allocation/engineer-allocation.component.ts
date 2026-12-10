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
import { AddEngineerAllocationComponent } from './add-engineer-allocation/add-engineer-allocation.component';

@Component({
  selector: 'app-engineer-allocation',
  templateUrl: './engineer-allocation.component.html',
  styleUrls: ['./engineer-allocation.component.scss']
})
export class EngineerAllocationComponent {

  rowBtnConfig = [
    // Add button configurations as needed
  ];
  
  tableHeaders = [
    { key: 'allocation_no', display: 'Allocation Num' },
    { key: 'service_call_no', display: 'Service Call Num' },
    { key: 'customer_name', display: 'Customer Name' },
    { key: 'call_type', display: 'Call Type' },
    { key: 'status', display: 'Status' },
    { key: 'allocation_date', display: 'Allocation Date', format: 'dateFormat' },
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
    
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    
    this.onFilterChanged(this.filter);

    // Subscribe to master data if needed
    // this.masterService.getEngineerAllocationDataList().subscribe(dataList => {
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
        disabled: (item: any) => item.status !== 'Open' // Adjust condition as needed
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
  }

  getAll() {
    this.loadingService.show(); 
    this.apiService.get('engineer-allocation')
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
    this.tabService.changeMenuType("Add " + this.title, AddEngineerAllocationComponent, 'service/engineer-allocation/add', 0, this.menuId);
  }
  
  editItem(item: any) {
    this.tabService.changeMenuType("Edit " + this.title, AddEngineerAllocationComponent, 'service/engineer-allocation/edit/' + item.id, item.id, this.menuId);
  }

  viewItem(item: any) {
    this.modalService.viewDocument('Engineer Allocation', item.id);
  }

  downloadItem(item: any) {
    this.iconButtonService.downloadPdf(item, 'engineer_allocation');
  }

  onFilterChanged(filters: any): void {
    this.loadingService.show(); 
    this.apiService.post('engineer-allocation/search', filters)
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

  // Add any additional methods specific to Engineer Allocation
}