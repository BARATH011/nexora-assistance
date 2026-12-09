// sub-group-3.component.ts
import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { AddSubGroup3Component } from './add-sub-group-3/add-sub-group-3.component';

@Component({
  selector: 'app-sub-group-3',
  templateUrl: './sub-group-3.component.html',
  styleUrl: './sub-group-3.component.scss'
})
export class SubGroup3Component {

  tableHeaders = [
    { key: 'name', display: 'Sub Group 3 Name' },
    // { key: 'sub_group_2_name', display: 'Sub Group 2' },
    // { key: 'sub_group_1_name', display: 'Sub Group 1' },
    // { key: 'item_group_name', display: 'Item Group' },
    { key: 'is_active', display: 'Status', condition: (item) => item.is_active === 1 ? 'Active' : 'Inactive' },
  ];

  loading = false;
  dataList: any = [];
  modalRef: any;
  public userPermissions: any = {};
  public buttonConfig: any = {};

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  rowBtnConfig = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private loadingService: LoadingService,
    private userAccessService: UserAccessService,
  ) { }

  ngOnInit() {
    this.configureButtons();
    this.getAll();
  }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);

    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew(),
      };
    }
    if (this.userPermissions?.is_edit) {
      this.rowBtnConfig = [
        {
          name: 'Edit',
          class: 'btn-primary',
          onclick: (item: any) => this.editItem(item),
        }
      ];
    }
  }

  getAll() {
    this.loading = true;
    this.loadingService.show();
    this.apiService.get('subgroup3').subscribe(
      data => {
        this.dataList = data.data;
        this.loading = false;
        this.loadingService.hide();
      },
      error => {
        this.loading = false;
        this.loadingService.hide();
        console.error('Error fetching sub groups 3:', error);
        this.toastr.error('Failed to load Sub Group 3 data', 'Error');
      }
    );
  }

  addNew() {
    this.modalRef = this.modalService.showStaticModal('lg', 'Add ' + this.title, AddSubGroup3Component);
    this.modalRef.componentInstance.onSaved = () => this.getAll();
  }

  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('lg', 'Edit ' + this.title, AddSubGroup3Component);
    this.modalRef.componentInstance.itemId = item;
    this.modalRef.componentInstance.onSaved = () => this.getAll();
  }
}