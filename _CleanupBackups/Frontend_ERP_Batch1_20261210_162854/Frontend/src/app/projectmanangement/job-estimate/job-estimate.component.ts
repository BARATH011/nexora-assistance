import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddJobestimateComponent } from './add-jobestimate/add-jobestimate.component';
import { LoadingService } from 'src/app/_services/loading.service';
@Component({
  selector: 'app-job-estimate',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './job-estimate.component.html',
  styleUrl: './job-estimate.component.scss'
})
export class JobEstimateComponent {

  rowBtnConfig = [
    // {
    //   name: 'Edit',
    //   class: 'btn-primary',
    //   onclick: (item: any) => this.editItem(item)
    // },
    {
      name: 'View',
      class: 'btn-info',
      onclick: (item: any) => this.viewItem(item)
    },
    {
      name: 'Cancel',
      class: 'btn-warning',
      onclick: (item: any) => this.cancelItem(item)
    }
  ];
  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'jobestimate_no', display: 'Job Estimate No' },
    //{ key: 'jts_no', display: 'JTS No' },
    { key: 'customer_name', display: 'Customer Name' },
    { key: 'document_date', display: 'Document Date', format: 'dateFormat' },
    //{ key: 'status', display: 'Status' },
  ];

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
 @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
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
    private loadingService: LoadingService 
  ) { }

  ngOnInit() {
    this.configureButtons();
    let startDate = this.apiService.getStartOfMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    //this.getAll();
    this.onFilterChanged(this.filter);

  }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    // this.title = this.userPermissions.title;
    // Configure the Add New button
    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew(),

      };
    }
    // Configure row actions like Edit and Delete
    if (this.userPermissions?.is_edit) {
      this.rowBtnConfig = [
        {
          name: 'Edit',
          class: 'btn-primary',
          onclick: (item: any) => this.editItem(item),
        },
        // delete: {
        //   name: 'Delete',
        //   onclickevent: (row) => this.deleteRow(row),
        //   visible: this.userPermissions?.canDelete || false
        // }
      ];
    }
  }

  getAll() {
    this.loadingService.show();  
    this.apiService.get('jobestimates')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide();  
        },
        error => {
          console.error('Error fetching data:', error);
          this.loadingService.hide(); 
        }
      );
  }
  addNew() {
   //this.router.navigateByUrl('projectmanage/job-estimates/add');
    this.tabService.changeMenuType("Add " + this.title, AddJobestimateComponent, 'projectmanage/job-estimates/add', 0, this.menuId);
  }
  editItem(item: any) {
    //this.router.navigateByUrl('projectmanage/job-estimates/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddJobestimateComponent, 'projectmanage/job-estimates/edit/' + item.id, item.id, this.menuId);
  }

  viewItem(item: any) {
    const modalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    const modalRef = this.mService.open('ViewinvoiceComponent', modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = item.id;
  }

  cancelItem(item: any) {

  }

  onFilterChanged(filters: any): void {
    this.loadingService.show();  
    this.apiService.post('jobestimates/search', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide();  
        },
        error => {
          console.error('Error searching data:', error);
          this.loadingService.hide(); 
        }
      );
  }


}

