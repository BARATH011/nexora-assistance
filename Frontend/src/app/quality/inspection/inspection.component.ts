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
import { AddInspectionComponent } from './add-inspection/add-inspection.component'; // 👈 your Add component

@Component({
  selector: 'app-inspection',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './inspection.component.html',
  styleUrl: './inspection.component.scss'
})
export class InspectionComponent {

  rowBtnConfig = [
    {
      name: 'View',
      class: 'btn-info',
      onclick: (item: any) => this.viewItem(item)
    }
  ];

  tableHeaders = [
    { key: 'document_no', display: 'Document No' },
    { key: 'document_date', display: 'Date', format: 'dateFormat' },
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

  // private menuId = 3171;
  public userPermissions: any = {};
  public buttonConfig: any = {};
  // title: any;

  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @Input() state: any;
  @Input() itemId: any = { id: '' };
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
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
  ) { }

  ngOnInit() {
    this.configureButtons();
    this.filter.startDate = this.apiService.getStartOfMonth();
    this.filter.endDate = this.apiService.getCurrentDate();
    this.getAll();
  }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    // this.title = this.userPermissions.title || 'Inspection';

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
        onclick: (item: any) => this.editItem(item),
      });
    }
  }

  getAll() {
    this.loadingService.show();
    this.apiService.get('inspections') // Update API endpoint if different
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide();
        },
        error => {
          this.loadingService.hide();
          this.toastr.error('Failed to fetch inspections.', 'Error');
        }
      );
  }

  addNew() {
    this.tabService.changeMenuType("Add " + this.title, AddInspectionComponent, 'quality/inspection/add',0, this.menuId);
  }

  editItem(item: any) {
    this.tabService.changeMenuType("Edit " + this.title, AddInspectionComponent, 'quality/inspection/edit/' + item.id, item.id, this.menuId);
  }

  viewItem(item: any) {
    const modalOptions = {
      keyboard: false,
      size: 'lg'
    };
    const modalRef = this.mService.open('ViewInspectionComponent', modalOptions); // replace with actual component
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = item.id;
  }

  onFilterChanged(filters: any): void {
    this.loadingService.show();
    this.apiService.post('inspection/search', filters)
      .subscribe(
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
