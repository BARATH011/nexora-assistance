import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddcompareComponent } from './addcompare/addcompare.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { DownloadPdfFilesComponent } from '../download-pdf-files/download-pdf-files.component';

@Component({
  selector: 'purchase-comparequote',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './comparequote.component.html',
  styleUrl: './comparequote.component.scss'
})
export class ComparequoteComponent {


  rowBtnConfig = [
    
  ];
  tableHeaders = [
    { key: 'company_name', display: 'Company' },
    { key: 'comparequote_no', display: 'Compare Quote No' },
    { key: 'enquiry_no', display: 'Enquiry No' },
    { key: 'enquiry_date', display: 'Document Date', format: 'dateFormat' },
    { key: 'mrs_no', display: 'MRS Ref' },
    { key: 'preferedBy.first_name', display: 'Prefered By' },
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
  current_date: any;
 // private menuId = 45; // The ID for this menu
  public userPermissions: any = {};
  public buttonConfig: any = {};
  //title: any;
  enablePdfDownload: boolean = true;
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
    private masterService: MasterdataService,
    private iconButtonService: IconButtonService,
    public tabService: TabService,
    private loadingService: LoadingService
  ) { }

  ngOnInit() {
    this.configureButtons();
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    //this.getAll();
    this.onFilterChanged(this.filter);
    this.masterService.getPcomparequoteDataList().subscribe(dataList => {
      this.dataList = dataList;
    });
  }


  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    //this.title = this.userPermissions.title;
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
        disabled: (item: any) => item.status !== 'Open'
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
  }


  addNew() {
    //this.router.navigateByUrl('purchase/comparequotation/add');
    this.tabService.changeMenuType("Add " + this.title, AddcompareComponent, 'purchase/comparequotation/add', 0 , this.menuId)
  }
  editItem(item: any) {
    //this.router.navigateByUrl('purchase/comparequotation/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddcompareComponent, 'purchase/comparequotation/edit/' + item.id, item.id, this.menuId)

  }

  deleteItem(item: any): void {
    let item_id = item.id;
    this.apiService.get('purchasecomparequote/delete/' + item_id)
      .subscribe(
        data => {
          this.toastr.success(data.message, 'Success');
          // Optionally handle successful deletion here
          console.log('Purchase enquiry successfully deleted:', data);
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

  getAll() {
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('purchasecomparequote')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error fetching purchase compare quotes:', error);
        }
      );
  }

  onFilterChanged(filters: any): void {
    this.loading = true;
    this.loadingService.show();

    this.apiService.post('purchasecomparequote/search', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error filtering purchase compare quotes:', error);
        }
      );
  }

  viewItem(item: any) {
    this.modalService.viewDocument('Purchase Compare Quotation', item.id);
  }
  onPdfDownload() {
    console.log('Download PDF button clicked');
    
    const modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    
    const modalRef = this.mService.open(DownloadPdfFilesComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  
    modalRef.componentInstance.documentType = 'purchase_comparequote'; 
    
   
    modalRef.componentInstance.selectedFile.subscribe((file: any) => {
      console.log('Selected file:', file);
      modalRef.close();
    });
  }
  downloadItem(item: any) {

    this.iconButtonService.downloadPdf(item, 'purchase_compare_quotation');
  }
}
