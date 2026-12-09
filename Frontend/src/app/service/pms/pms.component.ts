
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
import { AddPmsComponent } from './add-pms/add-pms.component';

@Component({
  selector: 'app-pms',
  templateUrl: './pms.component.html',
  styleUrls: ['./pms.component.scss']
})
export class PMSComponent {

  rowBtnConfig = [
    // Add button configurations as needed
  ];
  
  tableHeaders = [
    { key: 'customer_name', display: 'Customer Name' },
    { key: 'pms_no', display: 'PMS No' },
    { key: 'start_date', display: 'Start Date', format: 'dateFormat'  },
    { key: 'end_date', display: 'End Date', format: 'dateFormat'  },
    { key: 'status', display: 'Status' },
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
    // this.masterService.getServiceContractDataList().subscribe(dataList => {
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
    this.apiService.get('service-pms') // Update endpoint as needed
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
    this.tabService.changeMenuType("Add " + this.title, AddPmsComponent, 'service/pms/add', 0, this.menuId);
  }
  
  editItem(item: any) {
    this.tabService.changeMenuType("Edit " + this.title, AddPmsComponent, 'service/pms/edit/' + item.id, item.id, this.menuId);
  }

 viewItem(item: any) {
  const modalOptions: NgbModalOptions = {
    size: 'xl', backdrop: 'static', keyboard: false, windowClass: 'pms-modal',
  };
  const modalRef = this.mService.open(AddPmsComponent, modalOptions);
  modalRef.componentInstance.modalRef = modalRef;
  modalRef.componentInstance.viewMode = true;
  modalRef.componentInstance.itemId = item.id;
  modalRef.componentInstance.title = 'View PMS';
  modalRef.componentInstance.menuId = this.menuId;
}

  downloadItem(item: any) {
    this.iconButtonService.downloadPdf(item, 'PMS');
  }

  onFilterChanged(filters: any): void {
    this.loadingService.show(); 
    this.apiService.post('service-pms/search', filters) 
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

  // Add any additional methods specific to Service Contract
}
