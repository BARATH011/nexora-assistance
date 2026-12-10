import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { LoadingService } from 'src/app/_services/loading.service'; 
import { ToastrService } from 'ngx-toastr';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { AddpricelistComponent } from './addpricelist/addpricelist.component';
import { UserAccessService } from 'src/app/_services/user-access.service';

@Component({
  selector: 'app-pricelist',
  // standalone:true,
  // imports:[SharedModule],
  templateUrl: './pricelist.component.html',
  styleUrl: './pricelist.component.scss'
})
export class PricelistComponent {
  rowBtnConfig = [
  ];

  tableHeaders = [
    // {key:'code', display:'Code' },
    { key: 'name', display: 'Name' },
    // {key:'category', display:'Category'},
    // {key:'rate_percentage', display:'Rate %'},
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
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService
  ) { }

  ngOnInit() {
    this.configureButtons();
    this.getAll();
    this.masterService.getDataList().subscribe(dataList => {
      this.dataList = dataList;
    });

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
  getAll() {
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('pricelist')
      .subscribe(
        data => {
          this.dataList = [
            ...(data.data || []),
            { id: 'combined_bulk', name: 'BULK UPLOAD PRICES', is_active: 1 }
          ];
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error fetching price list:', error);
        }
      );
}
  addNew() {
    this.modalRef = this.modalService.showStaticModal('xl', 'Add Item', AddpricelistComponent);
  }
  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('xl', 'Edit Item', AddpricelistComponent);
    if (item.id === 'combined_bulk') {
      this.modalRef.componentInstance.combinedMode = true;
      this.modalRef.componentInstance.title = 'Bulk Upload Prices';
      return;
    }
    this.modalRef.componentInstance.itemId = item.id;
    this.modalRef.componentInstance.title = item.name;
  }

  saveItem(model: any) {
    this.zone.run(() => {
      this.apiService.post('pricelist/add', { name: model.name })
        .subscribe(
          data => {
            if (data.status == "success") {
              this.toastr.success(data.message, 'Success');
              // this.getAll();
              this.dataList = data.data;
              this.cdr.detectChanges();
              console.log('this.dataList:' + JSON.stringify(this.dataList));
              this.modalService.close();


            }
            else {
              this.toastr.success(data.message, 'Error');
            }
          });
    });
  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('pricelist/update/' + itemId, { name: model.name })
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            //this.branchList = data.data;
            //this.getAll();
            this.cdr.detectChanges();
            // console.log('this.branchList:'+JSON.stringify(this.branchList));

            this.modalService.close();

          } else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }
}
