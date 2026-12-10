import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-inward-inspection',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './inward-inspection.component.html',
  styleUrl: './inward-inspection.component.scss'
})
export class InwardInspectionComponent {

  rowBtnConfig = [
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
  { key: 'document_no', display: 'Document No' },
  { key: 'document_date', display: 'Document Date' },
  { key: 'grn_no', display: 'GRN No' },
  { key: 'type', display: 'Type' },
  { key: 'inspection_status', display: 'Inspection Status' },
  { key: 'status', display: 'Status' }
];

  loading = false;
  dataList: any = [];
  filter: any = {
    search: '',
    startDate: '',
    endDate: '',
    status: 'All',
    currentPage: 1,
    totalPage: 1
  };
  // title: any;
  // private menuId = 3172; 
   @Input('tabId') tabId!: number;
  @Input() state: any;
  @Input() tabFlg!: number;
  @Input('title') title!: string;
     @Input() itemId: any = { id: '' };
  @Input('menuId') menuId!: number;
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
    private tabService: TabService,
    private toastr: ToastrService,
    private userAccessService: UserAccessService,
    private masterService: MasterdataService,
    private loadingService: LoadingService
  ) {}

  ngOnInit() {
    this.configureButtons();
    this.filter.startDate = this.apiService.getStartOfMonth();
    this.filter.endDate = this.apiService.getCurrentDate();
    this.getAll();
  }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    // this.title = this.userPermissions.title;

    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew()
      };
    }

    if (this.userPermissions?.is_edit) {
      this.rowBtnConfig.unshift({
        name: 'Edit',
        class: 'btn-primary',
        onclick: (item: any) => this.editItem(item)
      });
    }
  }

  getAll() {
    this.loadingService.show();
    this.apiService.get('inward-inspection/list').subscribe(
      data => {
        this.dataList = data.data;
        this.loadingService.hide();
      },
      error => {
        this.loadingService.hide();
        this.toastr.error('Failed to fetch data.', 'Error');
      }
    );
  }

  addNew() {

    this.tabService.changeMenuType("Add " + this.title, InwardInspectionComponent, 'quality/inward-inspection/add', 0, this.menuId);
  }

  editItem(item: any) {
    this.tabService.changeMenuType("Edit " + this.title, InwardInspectionComponent, 'quality/inward-inspection/edit/' + item.id, item.id, this.menuId);
  }

  viewItem(item: any) {
    // Replace 'ViewModalComponent' with the actual modal component if you have one
    const modalRef = this.mService.open('ViewModalComponent', { keyboard: false, size: 'lg' });
    modalRef.componentInstance.document_id = item.id;
  }

  cancelItem(item: any) {
    // You can implement cancel logic here
  }

  onFilterChanged(filters: any): void {
    this.loadingService.show();
    this.apiService.post('inward-inspection/search', filters).subscribe(
      data => {
        this.dataList = data.data;
        this.loadingService.hide();
      },
      error => {
        this.loadingService.hide();
      //  this.toastr.error('Error applying filters.', 'Error');
      }
    );
  }
}
