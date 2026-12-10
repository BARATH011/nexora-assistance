import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { TabService } from 'src/app/_services/tab.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { AddItemConversionComponent } from './add-item-conversion/add-item-conversion.component';
@Component({
  selector: 'app-item-conversion',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './item-conversion.component.html',
  styleUrl: './item-conversion.component.scss'
})
export class ItemConversionComponent {
  
      rowBtnConfig = [
        // {
        //   name: 'Edit',
        //   class: 'btn-primary',
        //   onclick: (item: any) => this.editItem(item)
        // },
        {
          name: 'View',
          class: 'btn-info',
          onclick: (item: any) => this.viewItem(item)
        },
        {
          name: 'Cancel',
          class: 'btn-warning',
          onclick: (item: any) => this.cancelItem(item)
        }
      ];
      tableHeaders = [
        // {key:'id', display:'#' },
        { key: 'conversion_no', display: 'Conversion No' },
        { key: 'location.name', display: 'Location' },
        { key: 'from_warehouse.name', display: 'From WareHouse' },
        { key: 'to_warehouse.name', display: 'To WareHouse' },
        
        { key: 'document_date', display: 'Document Date', format: 'dateFormat' },
        { key: 'preparedBy.name', display: 'Prepared By' },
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
        private mService: NgbModal,
        private modalService: ModalService,
        private apiService: ApiService,
        private cdr: ChangeDetectorRef,
        private zone: NgZone,
        private toastr: ToastrService,
        private tabService: TabService,
        private userAccessService: UserAccessService,
        private loadingService: LoadingService
      ) { }
    
      ngOnInit() {
        this.configureButtons();
        let startDate = this.apiService.getStartOfMonth();
        let endDate = this.apiService.getCurrentDate();
        this.filter.startDate = startDate;
        this.filter.endDate = endDate;
        //this.getAll();
        this.onFilterChanged(this.filter);
    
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
      
        this.apiService.get('itemconversion')
          .subscribe(
            data => {
              this.dataList = data.data;
              this.loadingService.hide();
            },
            error => {
              this.loadingService.hide();
              this.toastr.error('Failed to load item conversions.', 'Error');
            }
          );
      }
      
      addNew() {
        // this.router.navigateByUrl('productions/item-conversion/add');
        this.tabService.changeMenuType("Add " + this.title, AddItemConversionComponent, 'productions/item-conversion/add', 0, this.menuId)
    
      }
      editItem(item: any) {
        // this.router.navigateByUrl('productions/item-conversion/edit/' + item.id);
        this.tabService.changeMenuType("Edit " + this.title, AddItemConversionComponent, 'productions/item-conversion/edit/' + item.id, item.id, this.menuId)
  
      }
    
      viewItem(item: any) {
        const modalOptions = {
          // backdrop: 'static',
          keyboard: false,
          size: 'lg'
        };
        const modalRef = this.mService.open('ViewinvoiceComponent', modalOptions);
        modalRef.componentInstance.modalRef = modalRef;
        modalRef.componentInstance.document_id = item.id;
      }
    
      cancelItem(item: any) {
    
      }
    
      onFilterChanged(filters: any): void {
        this.loadingService.show(); 
      
        this.apiService.post('itemconversion/search', filters)
          .subscribe(
            data => {
              this.dataList = data.data;
              this.loadingService.hide();
            },
            error => {
              this.loadingService.hide(); 
              this.toastr.error('Failed to fetch filtered results.', 'Error');
            }
          );
      }
      
    
    
    }
    
    