import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { AddMcarriedoutComponent } from './add-mcarriedout/add-mcarriedout.component';
import { TabService } from 'src/app/_services/tab.service';
import { LoadingService } from 'src/app/_services/loading.service';


@Component({
  selector: 'app-maintenance-carriedout',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './maintenance-carriedout.component.html',
  styleUrl: './maintenance-carriedout.component.scss'
})
export class MaintenanceCarriedoutComponent {


  rowBtnConfig = [];
  tableHeaders = [
    // {key:'id', display:'#' },
    {key:'company_name', display:'Company' },
    { key: 'carriedout_no', display: 'Carried No' },
    { key: 'location.name', display: 'Location' },
    { key: 'vehicles.item_no', display: 'Fleet No' },
    { key: 'description', display: 'Description' },
    { key: 'document_date', display: 'Document Date', format: 'dateFormat' },
    { key: 'technician.name', display: 'Technician' },
    { key: 'status', display: 'Status' },
  ];
  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  title: any;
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
  private menuId = 137; // The ID for this menu
  public userPermissions: any = {};
  public buttonConfig: any = {};
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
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
      this.rowBtnConfig = [
        {
          name: 'Edit',
          class: 'btn-primary',
          onclick: (item: any) => this.editItem(item),
          disabled: (item: any) => item.status !== 'Open'
        },
        // delete: {
        //   name: 'Delete',
        //   onclickevent: (row) => this.deleteRow(row),
        //   visible: this.userPermissions?.canDelete || false
        // }
      ];
    }
    if (this.userPermissions?.is_view) {
      this.rowBtnConfig.push({
        name: 'View',
        class: 'btn-primary',
        onclick: (item: any) => this.viewItem(item),
      })

    }
  }



  addNew() {
    //this.router.navigateByUrl('maintenance/maintenance-carried/add');
    this.tabService.changeMenuType("Add " + this.title, AddMcarriedoutComponent, 'maintenance/maintenance-carried/add')
  }
  editItem(item: any) {
    //this.router.navigateByUrl('maintenance/maintenance-carried/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddMcarriedoutComponent, 'maintenance/maintenance-carried/edit/' + item.id, item.id)
  }
    
  viewItem(item: any) {
    this.modalService.viewDocument('Maintenance Carried Out', item.id);
  }

  getAll() {
    this.loadingService.show(); 
  
    this.apiService.get('maintenancecarriedout')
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
  
  onFilterChanged(filters: any): void {
    this.loadingService.show();
  
    this.apiService.post('maintenancecarriedout/search', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide(); 
        },
        error => {
          console.error('Error applying filters:', error);
          this.loadingService.hide();
        }
      );
  }
  

}
