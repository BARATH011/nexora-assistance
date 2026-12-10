import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { VieworderComponent } from './vieworder/vieworder.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddorderComponent } from './addorder/addorder.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { DownloadPdfFilesComponent } from '../download-pdf-files/download-pdf-files.component';
import { Subscription } from 'rxjs';
import { ExportChoiceService } from 'src/app/_services/export-choice.service';
import { BpViewHandoffService } from 'src/app/_services/bp-view-handoff.service';
import { AddpartnerComponent } from 'src/app/masters/businesspartner/addpartner/addpartner.component';
@Component({
  selector: 'purchase-orders',

  templateUrl: './orders.component.html',
  styleUrl: './orders.component.scss'
})
export class OrdersComponent {

  rowBtnConfig = [];
  tableHeaders = [
    { key: 'company_name', display: 'Company' },
    { key: 'order_no', display: 'Order No' },
    {
      key: 'name',
      display: 'Name',
      format: 'codeIconName',
      getCode: (item: any) => item.vendor_code,
      getName: (item: any) => item.name,
      onclick: (item: any) => this.viewVendorHistory(item),
    },
    { key: 'order_date', display: 'Order Date', format: 'dateFormat' },
    // { key: 'mrs_no', display: 'MRS Ref' },
    { key: 'total', display: 'Total', format: 'numberFormat' },
    { key: 'narration', display: 'Comments' },
    { key: 'status', display: 'Status' },
  ];
  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  private refreshSub!: Subscription;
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

  tableOptions = {
  excel: true,
  title: 'Purchase Order',
  is_grandTotal: false,
  buttonAlign: 'right',
};

enablePdfDownload: boolean = true;
  current_date: any;
 // private menuId = 46; // The ID for this menu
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
    public tabService: TabService,
    private iconButtonService: IconButtonService,
    private loadingService: LoadingService,
    private masterService: MasterdataService,
    private exportChoiceService: ExportChoiceService,
    private bpViewHandoff: BpViewHandoffService,

  ) { }

  ngOnInit() {
    this.configureButtons();
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    //this.getAll();
    this.onFilterChanged(this.filter);
    this.masterService.getPorderDataList().subscribe(dataList => {
      this.dataList = dataList;
    });

     this.refreshSub = this.tabService.refreshTabObservable.subscribe((key) => {
      if (key === 'purchase/orders') {
        this.onFilterChanged(this.filter);
      }
    });
  }

  ngOnDestroy() {
    this.refreshSub?.unsubscribe();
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
      this.rowBtnConfig.push({
        name: 'Edit',
        class: 'btn-primary',
        onclick: (item: any) => this.editItem(item),
        disabled: (item: any) => (item.status !== 'Open' && item.status !== "Pending")
      });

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
    // if (this.userPermissions?.is_edit) {
    //   this.rowBtnConfig = [
    //     {
    //       name: 'Edit',
    //       class: 'btn-primary',
    //       onclick: (item: any) => this.editItem(item),
    //       disabled: (item: any) => item.status !== 'Open'
    //     },
    //     {
    //       name: 'Logs',
    //       class: 'btn-info',
    //       onclick: (item: any) => this.viewLog(item)
    //     },
    //     // delete: {
    //     //   name: 'Delete',
    //     //   onclickevent: (row) => this.deleteRow(row),
    //     //   visible: this.userPermissions?.canDelete || false
    //     // }
    //   ];
    // }
  }

  getAll() {
    this.apiService.get('purchaseorder')
      .subscribe(
        data => {
          //  console.log(data.message);
          this.dataList = data.data;
          // console.log('this.dataList:'+JSON.stringify(this.dataList));
        });
  }
  addNew() {
    // this.router.navigateByUrl('purchase/orders/add');
    this.tabService.changeMenuType("Add " + this.title, AddorderComponent, 'purchase/orders/add', 0 , this.menuId)

  }
  editItem(item: any) {
    //this.router.navigateByUrl('purchase/orders/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddorderComponent, 'purchase/orders/edit/' + item.id, item.id, this.menuId)

  }

  viewItem(item: any) {

    this.modalService.viewDocument('Purchase Orders', item.id);
  }

  viewVendorHistory(item: any): void {
    const bpId = item.vendor_id || item.customer_id;
    if (!bpId) return;

    this.bpViewHandoff.set({
      bp_id: bpId,
      openTab: 'history'
    });

    this.tabService.changeMenuType(
      'Edit Business Partner',
      AddpartnerComponent,
      'masters/businesspartner/edit',
      bpId,
      18
    );
  }

  viewLog(item: any) {
    this.modalService.viewDocumentLog("purchaseorder", item.id);
  }

  deleteItem(item: any): void {
    let item_id = item.id;
    this.apiService.get('purchaseorder/delete/' + item_id)
      .subscribe(
        data => {
          this.toastr.success(data.message, 'Success');
          // Optionally handle successful deletion here
          console.log('Purchase order successfully deleted:', data);
          this.dataList = data.data;
          // Remove the item from the array
          // this.dataList.splice(index, 1);
          // Ensure change detection picks up the change
          this.dataList = [...this.dataList];
        },
        error => {
          // Handle error scenario
          console.error('Error deleting item:', error);
        }
      );
  }

  onFilterChanged(filters: any): void {
    //alert(1);
    this.loadingService.show();
    this.apiService.post('purchaseorder/search', filters)
      .subscribe({
        next: (data) => {
          this.dataList = data.data;
        },
        error: (error) => {
          console.error('Error generating PDF:', error);
          // Handle error (show toast/message)
        },
        complete: () => {
          this.loadingService.hide();
        }
      });

  }

onPdfDownload() {
  console.log('Download PDF button clicked');
  
  const modalOptions: NgbModalOptions = {
    keyboard: false,
    size: 'lg'
  };
  
  const modalRef = this.mService.open(DownloadPdfFilesComponent, modalOptions);
  modalRef.componentInstance.modalRef = modalRef;

  modalRef.componentInstance.documentType = 'purchase_orders'; 
  
 
  modalRef.componentInstance.selectedFile.subscribe((file: any) => {
    console.log('Selected file:', file);
    modalRef.close();
  });
}


// downloadPdf() {
//   console.log('Download PDF button clicked');
  
//   const modalOptions: NgbModalOptions = {
//     keyboard: false,
//     size: 'lg'
//   };
  
//   const modalRef = this.mService.open(DownloadPdfFilesComponent, modalOptions);
//   modalRef.componentInstance.modalRef = modalRef;

//   modalRef.componentInstance.documentType = 'purchase_orders'; 
  
 
//   modalRef.componentInstance.selectedFile.subscribe((file: any) => {
//     console.log('Selected file:', file);
//     modalRef.close();
//   });
// }
  downloadItem(item: any) {
    this.exportChoiceService.showChoice(item, 'purchase_orders', this.tableHeaders, 'Purchase Order');
  }

}
