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
import { AddServiceCompletionComponent } from './add-service-completion/add-service-completion.component';

@Component({
  selector: 'app-service-completion',
  templateUrl: './service-completion.component.html',
  styleUrls: ['./service-completion.component.scss']
})
export class ServiceCompletionComponent {

  rowBtnConfig = [
    // Add button configurations as needed
  ];
  
  tableHeaders = [
    { key: 'job_card_no', display: 'Job Card Num' },
    { key: 'customer_name', display: 'Customer Name' },
    { key: 'request_type', display: 'Request Type' },
    { key: 'service_type', display: 'Service Type' },
    { key: 'status', display: 'Status' },
    { key: 'completion_date', display: 'Completion Date', format: 'dateFormat' },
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
    // this.masterService.getServiceCompletionDataList().subscribe(dataList => {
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
        disabled: (item: any) => item.status !== 'Completed' // Only allow editing if not completed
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
    this.apiService.get('service-completion')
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
    this.tabService.changeMenuType("Add " + this.title, AddServiceCompletionComponent, 'service/service-completion/add', 0, this.menuId);
  }
  
  editItem(item: any) {
    this.tabService.changeMenuType("Edit " + this.title, AddServiceCompletionComponent, 'service/service-completion/edit/' + item.id, item.id, this.menuId);
  }

  viewItem(item: any) {
    this.modalService.viewDocument('Service Completion', item.id);
  }

  downloadItem(item: any) {
    this.iconButtonService.downloadPdf(item, 'service_completion');
  }

  onFilterChanged(filters: any): void {
    this.loadingService.show(); 
    this.apiService.post('service-completion/search', filters)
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

  // Add any additional methods specific to Service Completion
}