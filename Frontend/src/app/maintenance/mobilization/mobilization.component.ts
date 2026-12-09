import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddMobilizationComponent } from './add-mobilization/add-mobilization.component';
import { LoadingService } from 'src/app/_services/loading.service';
@Component({
  selector: 'app-mobilization',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './mobilization.component.html',
  styleUrl: './mobilization.component.scss'
})
export class MobilizationComponent {


  rowBtnConfig = [
    {
      name: 'Edit',
      class: 'btn-primary',
      onclick: (item: any) => this.editItem(item)
    }
  ];
  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'mobilization_no', display: 'Mobi No' },
    { key: 'location.name', display: 'Location' },

    { key: 'document_date', display: 'Document Date', format: 'dateFormat' },

    //{ key: 'status', display: 'Status' },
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
  private menuId = 140; // The ID for this menu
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
    this.apiService.get('mobilization').subscribe(
      data => {
        this.dataList = data.data;
        this.loadingService.hide();
      },
      error => {
        this.loadingService.hide();
      }
    );
  }
  addNew() {
    //this.router.navigateByUrl('maintenance/mobilization/add');
    this.tabService.changeMenuType("Add " + this.title, AddMobilizationComponent, 'maintenance/mobilization/add')
  }
  editItem(item: any) {
    //this.router.navigateByUrl('maintenance/mobilization/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddMobilizationComponent, 'maintenance/mobilization/edit/' + item.id, item.id)
  }

   
  
    viewItem(item: any) {
       this.modalService.viewDocument('Mobilization', item.id);
    }

    onFilterChanged(filters: any): void {
      this.loadingService.show();
      this.apiService.post('mobilization/search', filters).subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide();
        },
        error => {
          this.loadingService.hide();
        }
      );
    }

}
