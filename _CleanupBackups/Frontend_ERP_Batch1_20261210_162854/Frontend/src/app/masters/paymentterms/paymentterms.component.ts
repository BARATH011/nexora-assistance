import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { AddpaytermsComponent } from './addpayterms/addpayterms.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { LoadingService } from 'src/app/_services/loading.service'; 

 
@Component({
  selector: 'app-paymentterms',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './paymentterms.component.html',
  styleUrl: './paymentterms.component.scss'
})
export class PaymenttermsComponent {

  rowBtnConfig = [
  ];

  tableHeaders = [
    { key: 'code', display: 'Code' },
    { key: 'name', display: 'Name' },
    { key: 'due_date_based_on', display: 'Due Date Base On' },
    { key: 'is_active', display: 'Status', condition: (item) => item.is_active === 1 ? 'Active' : 'Inactive' },
  ];
  loading = false;
  returnUrl: string | undefined;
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
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private masterService: MasterdataService,
    private warehouseService: WarehouseService,
    private toastr: ToastrService,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService 
  ) { }

  ngOnInit() {
    this.configureButtons();
    this.getAll();
    
    this.loadingService.show();
    this.warehouseService.getPaymenttermList().subscribe(dataList => {
        this.dataList = dataList;
        this.loadingService.hide();
    });
}

getAll() {
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('paymentterms')
        .subscribe(
            data => {
                this.dataList = data.data;
                this.loading = false;
                this.loadingService.hide();
            },
            error => {
                this.loading = false;
                this.loadingService.hide();
                console.error('Error fetching payment terms:', error);
            }
        );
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

 
  addNew() {
    this.modalRef = this.modalService.showStaticModal('lg', 'Add Item', AddpaytermsComponent);
  }
  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('lg', 'Edit Item', AddpaytermsComponent);
    this.modalRef.componentInstance.itemId = item;
  }


}
