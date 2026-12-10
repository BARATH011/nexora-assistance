import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddJobtransmittalComponent } from './add-jobtransmittal/add-jobtransmittal.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { ViewJobtransmittalComponent } from './view-jobtransmittal/view-jobtransmittal.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';

@Component({
  selector: 'app-job-transmittal-sheet',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './job-transmittal-sheet.component.html',
  styleUrl: './job-transmittal-sheet.component.scss'
})
export class JobTransmittalSheetComponent {

  rowBtnConfig = [

  ];
  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'jts_no', display: 'JTS No' },
    { key: 'job_code', display: 'Project Code' },
    { key: 'job_name', display: 'Project Name' },
    { key: 'client_name', display: 'Client Name' },
    { key: 'document_date', display: 'Document Date', format: 'dateFormat' },
    { key: 'status', display: 'Status' },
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
 // private menuId = 2146; // The ID for this menu
  public userPermissions: any = {};
  public buttonConfig: any = {};
  //title: any;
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
    private iconButtonService: IconButtonService,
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
          disabled: (item: any) => item.status !== 'Open'
        },
        // delete: {
        //   name: 'Delete',
        //   onclickevent: (row) => this.deleteRow(row),
        //   visible: this.userPermissions?.canDelete || false
        // }
      ];
    }

    if (this.userPermissions?.is_view) {
      this.rowBtnConfig.push({
        name: 'View',
        class: 'btn-primary',
        onclick: (item: any) => this.viewItem(item),
      })
      this.rowBtnConfig.push({
        name: 'Download',
        class: 'btn-primary',
        onclick: (item: any) => this.downloadItem(item),
      })

    }
  }

  getAll() {
    this.loadingService.show();
    this.apiService.get('jobtransmittal')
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
    // this.router.navigateByUrl('projectmanage/job-transmittal/add');
    this.tabService.changeMenuType("Add " + this.title, AddJobtransmittalComponent, 'projectmanage/job-transmittal/add', 0 , this.menuId);
  }
  editItem(item: any) {
    //this.router.navigateByUrl('projectmanage/job-transmittal/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddJobtransmittalComponent, 'projectmanage/job-transmittal/edit/' + item.id, item.id, this.menuId);
  }

  viewItem(item: any) {
    const modalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'xl'
    };
    const modalRef = this.mService.open(ViewJobtransmittalComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = item.id;
  }

  cancelItem(item: any) {

  }

  onFilterChanged(filters: any): void {
    this.loadingService.show();
    this.apiService.post('jobtransmittal/search', filters)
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

  downloadItem(item: any) {

    //this.iconButtonService.viewReport(item, '/reports/sales-invoice');
    this.iconButtonService.downloadPdf(item, 'jobtransmittal');
  }

}

