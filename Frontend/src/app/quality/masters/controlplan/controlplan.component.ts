import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { ModalService } from 'src/app/_services/modal.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { TabService } from 'src/app/_services/tab.service';
import { AddControlPlanComponent } from './add-control-plan/add-control-plan.component';
import { UserAccessService } from 'src/app/_services/user-access.service';

@Component({
  selector: 'app-controlplan',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './controlplan.component.html',
  styleUrl: './controlplan.component.scss'
})
export class ControlplanComponent {

  buttonConfig = {
    name: 'Add New',
    onclickevent: () => this.addNew()
  };

  rowBtnConfig = [
    {
      name: 'Edit',
      class: 'btn-primary',
      onclick: (item: any) => this.editItem(item)
    }
  ];

 tableHeaders = [
  { key: 'document_no', display: 'Document No' },
  { key: 'item_name', display: 'Item Name' },
  { key: 'item_code', display: 'Item Code' },
  { key: 'customer', display: 'Customer' },
  { key: 'status', display: 'Status' },
  // { key: 'revision_no', display: 'Revision No' },
  // { key: 'revision_date', display: 'Revision Date' },
  // { key: 'plan_type', display: 'Plan Type' },
  { key: 'remarks', display: 'Remarks' }
];

  dataList: any = [];
  modalRef: any;
  loading = false;

  @Input() state: any;
  @Input() itemId: any = { id: '' };
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  // private menuId = 4173;
  // title: any;
    @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  filter: any = {
    search_based_on: '',
    search: '',
    startDate: '',
    endDate: '',
    status: 'All',
    currentPage: 1,
    totalPage: 1
  };
  public userPermissions: any = {};
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
     private tabService: TabService,
    private masterService: MasterdataService,
     private userAccessService: UserAccessService,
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
    this.apiService.get('controlplan')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide();
        },
        error => {
          this.loadingService.hide();
          console.error(error);
        }
      );
  }

    addNew() {
      this.tabService.changeMenuType("Add " + this.title, AddControlPlanComponent, 'quality/controlplan/add', 0, this.menuId);
    }
  
    editItem(item: any) {
      this.tabService.changeMenuType("Edit " + this.title, AddControlPlanComponent, 'quality/controlplan/edit/' + item.id, item.id, this.menuId);
    }
}