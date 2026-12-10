import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { LoadingService } from 'src/app/_services/loading.service';
import { ToastrService } from 'ngx-toastr';
import { AddopertaionComponent } from './addopertaion/addopertaion.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';

@Component({
  selector: 'app-operations',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './operations.component.html',
  styleUrl: './operations.component.scss'
})
export class OperationsComponent {


  // buttonConfig = {
  //   name: 'Add New',
  //   onclickevent: () => this.addNew()
  // };
  rowBtnConfig = [
    {
      name: 'Edit',
      class: 'btn-primary',
      onclick: (item: any) => this.editItem(item)
    }
  ];

  tableHeaders = [
    // {key:'id', display:'#'},
    { key: 'type', display: 'Type' },
    { key: 'item_no', display: 'Item No' },
    { key: 'description', display: 'Description' },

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
    this.masterService.getOperationDataList().subscribe(dataList => {
      this.dataList = dataList;
    });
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
    this.apiService.get('operations')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide();
          console.log('this.dataList:', JSON.stringify(this.dataList));
        },
        error => {
          this.loadingService.hide();
          console.error(error);
        }
      );
  }
  addNew() {
    this.modalRef = this.modalService.showStaticModal('lg', 'Add Item', AddopertaionComponent);
  }
  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('lg', 'Edit Item', AddopertaionComponent);
    this.modalRef.componentInstance.itemId = item.id;
  }

  saveItem(model: any) {
    this.loadingService.show();
    this.zone.run(() => {
      this.apiService.post('operations/add', { name: model.name })
        .subscribe(
          data => {
            this.loadingService.hide();
            if (data.status == "success") {
              this.toastr.success(data.message, 'Success');
              this.dataList = data.data;
              this.cdr.detectChanges();
              this.modalService.close();
            } else {
              this.toastr.error(data.message, 'Error');
            }
          },
          error => {
            this.loadingService.hide();
            console.error(error);
            this.toastr.error('Failed to add item.', 'Error');
          }
        );
    });
  }

  updateItem(model: any) {
    this.loadingService.show();
    let itemId = model.id;
    this.apiService.post('operations/update/' + itemId, { name: model.name })
      .subscribe(
        data => {
          this.loadingService.hide();
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.cdr.detectChanges();
            this.modalService.close();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error => {
          this.loadingService.hide();
          console.error(error);
          this.toastr.error('Failed to update item.', 'Error');
        }
      );
  }
}
