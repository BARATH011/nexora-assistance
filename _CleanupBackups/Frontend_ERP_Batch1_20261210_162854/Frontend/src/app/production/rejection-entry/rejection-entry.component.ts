import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddRejectionComponent } from './add-rejection/add-rejection.component';

@Component({
  selector: 'app-rejection-entry',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './rejection-entry.component.html',
  styleUrl: './rejection-entry.component.scss'
})
export class RejectionEntryComponent {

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
        { key: 'id', display: 'Rejection ID' },
        { key: 'type', display: 'Type' },
        { key: 'LocationName', display: 'Location' },
        { key: 'item_no', display: 'Item Code' },
        { key: 'ItemName', display: 'Item Name' },

        { key: 'document_date', display: 'Document Date', format: 'dateFormat' },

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
        private tabService: TabService,
        private toastr: ToastrService,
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

        this.apiService.get('productionrejectionentry')
          .subscribe(
            data => {
              this.dataList = data.data;
              this.loadingService.hide();
            },
            error => {
              this.loadingService.hide();
              this.toastr.error('Failed to load data', 'Error');
            }
          );
      }

      addNew() {
      //  this.router.navigateByUrl('productions/rejection-entry/add');
        this.tabService.changeMenuType("Add " + this.title, AddRejectionComponent, 'productions/rejection-entry/add',null, this.menuId)

      }
      editItem(item: any) {
      //  this.router.navigateByUrl('productions/rejection-entry/edit/' + item.id);
        this.tabService.changeMenuType("Edit " + this.title, AddRejectionComponent, 'productions/rejection-entry/edit/' + item.id, item.id, this.menuId)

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

        this.apiService.post('productionrejectionentry/search', filters)
          .subscribe(
            data => {
              this.dataList = data.data;
              this.loadingService.hide();
            },
            error => {
              this.loadingService.hide();
              this.toastr.error('Failed to fetch data', 'Error');
            }
          );
      }


    }


