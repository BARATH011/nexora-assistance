import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { AddstageComponent } from './addstage/addstage.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { UserAccessService } from 'src/app/_services/user-access.service';

@Component({
  selector: 'app-stages-setup',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './stages-setup.component.html',
  styleUrl: './stages-setup.component.scss'
})
export class StagesSetupComponent {




  buttonConfig = {
    name: 'Add New',
    onclickevent: () => this.addNew()
  };
  rowBtnConfig = [
    {
      name: 'Edit',
      class: 'btn-primary',
      onclick: (item: any) => this.editItem(item)
    },
    // {
    //   name: 'View',
    //   class: 'btn-info',
    //   onclick: (item: any) => this.viewItem(item)
    // },
    // {
    //   name: 'Cancel',
    //   class: 'btn-warning',
    //   onclick: (item: any) => this.cancelItem(item)
    // },
    // {
    //   name: 'Delete',
    //   class: 'btn-danger',
    //   onclick: (item: any) => this.deleteItem(item)
    // }
  ];
  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'stage_name', display: 'Stage Name' },
    { key: 'stage_description', display: 'Description' },
    { key: 'no_of_approval', display: 'Authorizer Required' },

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
  @Input() state: any;
  @Input('itemId') itemId!: number | String;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  public userPermissions: any = {};
  
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private mService: NgbModal,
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
    this.loadingService.show();
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    // this.configureButtons();
    this.masterService.getDataList().subscribe(dataList => {
      this.dataList = dataList;
      this.onFilterChanged(this.filter);
      this.loadingService.hide();
    }, error => {
      this.loadingService.hide();
      console.error("Error fetching data", error);
    });
  }

  // configureButtons() {
  //   this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
  //   this.title = this.userPermissions.title;

  //   // Configure Add New button
  //   if (this.userPermissions?.is_addnew) {
  //     this.buttonConfig = {
  //       name: 'Add New',

  //       onclickevent: () => this.addNew(),
  //     };
  //   }

  //   // Row actions with icons
  //   if (this.userPermissions?.is_edit) {
  //     this.rowBtnConfig.push({
  //       icon: 'fa fa-edit',
  //       tooltip: 'Edit',
  //       class: 'btn-primary',
  //       onclick: (item: any) => this.editItem(item),
  //       disabled: (item: any) => item.status !== 'Open'
  //     });
  //   }

  //   if (this.userPermissions?.is_view) {
  //     this.rowBtnConfig.push({
  //       icon: 'fa fa-eye',
  //       tooltip: 'View',
  //       class: 'btn-info',
  //       onclick: (item: any) => this.viewItem(item),
  //     });
  //   }


  //   if (this.userPermissions?.is_delete) {
  //     this.rowBtnConfig.push({
  //       icon: 'fa fa-trash',
  //       tooltip: 'Delete',
  //       class: 'btn-danger',
  //       onclick: (item: any) => this.deleteItem(item),
  //     });
  //   }

  //   if (this.userPermissions?.is_delete) {
  //   this.rowBtnConfig.push({
  //     icon: 'fa fa-download',
  //     tooltip: 'Download',
  //     class: 'btn-success',
  //     onclick: (item: any) => this.downloadItem(item),
  //   });
  // }
  // }

  getAll() {
    this.loadingService.show();
    this.apiService.get('approvalstage')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide();
        },
        error => {
          this.loadingService.hide();
          console.error('Error fetching stages:', error);
        }
      );
  }

  downloadItem(item: any) {
    // this.loadingService.show();
    // this.apiService.downloadFile(`approvalstage/download/${item.id}`).subscribe(
    //   (blob: Blob) => {
    //     const link = document.createElement('a');
    //     link.href = window.URL.createObjectURL(blob);
    //     link.download = `Stage-${item.stage_name}.pdf`;
    //     link.click();
    //     this.loadingService.hide();
    //   },
    //   error => {
    //     this.toastr.error('Failed to download file', 'Error');
    //     this.loadingService.hide();
    //   }
    // );
  }

  addNew() {
    //this.router.navigateByUrl('approval/stages/add');
    this.modalRef = this.modalService.showStaticModal('lg', 'Add Item', AddstageComponent);

  }
  editItem(item: any) {
    //this.router.navigateByUrl('approval/stages/edit/'+item.id);
    this.modalRef = this.modalService.showStaticModal('lg', 'Edit Item', AddstageComponent);
    this.modalRef.componentInstance.itemId = item;

  }
  viewItem(item: any) {
    const modalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    const modalRef = this.mService.open('ViewIncomingComponent', modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.receipt_id = item.id;
  }

  cancelItem(item: any) {

  }
  deleteItem(item: any): void {
    this.loadingService.show();
    let item_id = item.id;
    this.apiService.get('purchaseinvoice/delete/' + item_id)
      .subscribe(
        data => {
          this.toastr.success(data.message, 'Success');
          this.dataList = data.data;
          this.dataList = [...this.dataList];
          this.loadingService.hide();
        },
        error => {
          this.loadingService.hide();
          console.error('Error deleting item:', error);
        }
      );
  }

  onFilterChanged(filters: any): void {
    this.loadingService.show();
    this.apiService.post('approvalstage/search', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide();
        },
        error => {
          this.loadingService.hide();
          console.error('Error filtering data:', error);
        }
      );
  }

}
