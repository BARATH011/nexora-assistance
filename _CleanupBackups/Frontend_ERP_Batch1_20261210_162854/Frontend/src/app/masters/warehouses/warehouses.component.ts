
import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { LoadingService } from 'src/app/_services/loading.service';
import { ToastrService } from 'ngx-toastr';
import { AddwarehouseComponent } from './addwarehouse/addwarehouse.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { UserAccessService } from 'src/app/_services/user-access.service';

@Component({
  selector: 'app-warehouses',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './warehouses.component.html',
  styleUrl: './warehouses.component.scss'
})
export class WarehousesComponent {

  rowBtnConfig = [
  ];

  tableHeaders = [
    { key: 'warehouse_code', display: 'Warehouse Code' },
    { key: 'warehouse_name', display: 'Warehouse Name' },
    { key: 'locations.name', display: 'Location' },
    { key: 'is_active', display: 'Status', condition: (item) => item.is_active === 1 ? 'Active' : 'Inactive' },
  ];

  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;

  //private menuId = 20; // The ID for this menu
  public userPermissions: any = {};
  public buttonConfig: any = {};
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  options: { excel: boolean; title: any; };
  //title: any;
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private loadingService: LoadingService,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private mService: NgbModal,
    private userAccessService: UserAccessService,

  ) { }

  ngOnInit() {
    this.configureButtons();
    this.options = { excel: true, title: this.title };
    this.getAll();
    this.masterService.getDataList().subscribe(dataList => {
      this.dataList = dataList;
    });
  }


  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title;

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
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('warehouses')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error fetching warehouses:', error);
        }
      );
  }
  addNew() {
    //this.modalRef =  this.modalService.showStaticModal('lg','Add Item', AddwarehouseComponent);
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg',
    };

    const modalRef = this.mService.open(AddwarehouseComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  }
  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('lg', 'Edit Item', AddwarehouseComponent);
    this.modalRef.componentInstance.itemId = item;
  }


}
