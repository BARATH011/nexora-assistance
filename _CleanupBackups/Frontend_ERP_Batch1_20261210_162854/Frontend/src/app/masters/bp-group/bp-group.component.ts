import { ChangeDetectorRef, Component, Inject, Input, NgZone, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { AddBpGroupComponent } from './add-bp-group/add-bp-group.component';
import { ToastrService } from 'ngx-toastr'; 
import { Subject } from 'rxjs';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service'; 

@Component({
  selector: 'app-bp-group',
  templateUrl: './bp-group.component.html',
  styleUrls: ['./bp-group.component.scss']
})
export class BpGroupComponent implements OnDestroy, OnInit  {
   
  rowBtnConfig = [];
  tableHeaders = [ 
    {key:'group_name', display:'Group Name'},
    {key:'description', display:'Description'},
    {key:'accounts_receivable.account_name', display:'Accounts Receivable'},
    {key:'down_payment_clearing_account.account_name', display:'Down Payment Clearing Account'},
    {key:'is_active', display:'Status', condition: (item) => item.is_active === 1 ? 'Active' : 'Inactive'},
  ];

  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;
  dtTrigger: Subject<any> = new Subject();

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
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    console.log(this.userPermissions);
    
    // Configure button visibility based on user permissions
    this.configureButtons();
    
    this.getBpGroup();
    
    this.masterService.getBpGroupDataList().subscribe(dataList => {
      this.dataList = dataList;
    });
  }

  configureButtons() {
    console.log(this.userPermissions);
    
    // Configure the Add New button
    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew(),
      };
    }
    
    // Configure row actions like Edit
    if (this.userPermissions?.is_edit) {
      this.rowBtnConfig = [
        {
          name: 'Edit',
          class: 'btn-primary',
          onclick: (item: any) => this.editItem(item),
        }
      ];
    }
    
    // Add Delete button if user has delete permission
    if (this.userPermissions?.is_delete) {
      this.rowBtnConfig.push({
        name: 'Delete',
        class: 'btn-danger',
        onclick: (item: any) => this.deleteItem(item),
      });
    }
  }

  getBpGroup() {
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('bp-group')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error fetching BP groups:', error);
          this.toastr.error('Error loading BP groups', 'Error');
        }
      );
  }

  addNew() {
    this.modalRef = this.modalService.showStaticModal('md', 'Add ' + this.title, AddBpGroupComponent);
    
    // Handle modal result if needed
    this.modalRef.result.then(
      (result) => {
        if (result === 'success') {
          this.getBpGroup(); // Refresh the list
        }
      },
      (reason) => {
        // Modal dismissed
      }
    );
  }

  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('md', 'Edit ' + this.title, AddBpGroupComponent);
    this.modalRef.componentInstance.itemId = item;
    
    // Handle modal result if needed
    this.modalRef.result.then(
      (result) => {
        if (result === 'success') {
          this.getBpGroup(); // Refresh the list
        }
      },
      (reason) => {
        // Modal dismissed
      }
    );
  }

  deleteItem(item: any) {
    if (confirm(`Are you sure you want to delete "${item.group_name}"?`)) {
      this.loadingService.show();
      
      this.apiService.delete('bp-group/' + item.id)
        .subscribe(
          data => {
            if (data.status === 'success') {
              this.toastr.success(data.message, 'Success');
              this.getBpGroup(); // Refresh the list
            } else {
              this.toastr.error(data.message, 'Error');
            }
            this.loadingService.hide();
          },
          error => {
            console.error('Error deleting BP group:', error);
            this.toastr.error('Error deleting BP group', 'Error');
            this.loadingService.hide();
          }
        );
    }
  }

  toggleStatus(item: any) {
    const newStatus = item.is_active === 1 ? 0 : 1;
    const statusText = newStatus === 1 ? 'activate' : 'deactivate';
    
    if (confirm(`Are you sure you want to ${statusText} "${item.group_name}"?`)) {
      this.loadingService.show();
      
      this.apiService.post('bp-group/change-status/' + item.id, { is_active: newStatus })
        .subscribe(
          data => {
            if (data.status === 'success') {
              this.toastr.success(data.message, 'Success');
              item.is_active = newStatus; // Update local status
            } else {
              this.toastr.error(data.message, 'Error');
            }
            this.loadingService.hide();
          },
          error => {
            console.error('Error changing BP group status:', error);
            this.toastr.error('Error changing status', 'Error');
            this.loadingService.hide();
          }
        );
    }
  }

  ngOnDestroy(): void {
    this.dtTrigger.unsubscribe();
  }
}