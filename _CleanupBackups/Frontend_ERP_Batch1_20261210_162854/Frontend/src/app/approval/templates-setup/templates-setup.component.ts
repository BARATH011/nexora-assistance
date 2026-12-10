import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { AddtemplateComponent } from './addtemplate/addtemplate.component';
import { LoadingService } from 'src/app/_services/loading.service';

@Component({
  selector: 'app-templates-setup',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './templates-setup.component.html',
  styleUrl: './templates-setup.component.scss'
})
export class TemplatesSetupComponent {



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
    { key: 'name', display: 'Name' },
    { key: 'description', display: 'Description' },

    { key: 'is_active', display: 'Status', condition: (item) => item.is_active === 1 ? 'Active' : 'Inactive' },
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
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private mService: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private loadingService: LoadingService
  ) { }

  ngOnInit() {
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    //this.getAll();
    this.onFilterChanged(this.filter);
  }


  getAll() {
    this.loadingService.show(); 
    this.apiService.get('approvaltemplate')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide(); 
        },
        error => {
          console.error('Error fetching data:', error);
          this.loadingService.hide(); 
        }
      );
  }

  addNew() {
    //  this.router.navigateByUrl('approval/templates/add');
    this.modalRef = this.modalService.showStaticModal('lg', 'Add Item', AddtemplateComponent);

  }
  editItem(item: any) {
    //this.router.navigateByUrl('approval/templates/edit/'+item.id);
    this.modalRef = this.modalService.showStaticModal('lg', 'Edit Item', AddtemplateComponent);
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
    let item_id = item.id;
    this.loadingService.show(); 
    this.apiService.get(`purchaseinvoice/delete/${item_id}`)
      .subscribe(
        data => {
          this.toastr.success(data.message, 'Success');
          this.dataList = data.data;
          this.dataList = [...this.dataList]; 
          this.loadingService.hide(); 
        },
        error => {
          console.error('Error deleting item:', error);
          this.loadingService.hide(); 
        }
      );
  }

  onFilterChanged(filters: any): void {
    this.loadingService.show(); 
    this.apiService.post('approvaltemplate/search', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide(); 
        },
        error => {
          console.error('Error searching data:', error);
          this.loadingService.hide(); 
        }
      );
  }


}
