import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { StatesComponent } from '../states/states.component';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { AddbranchComponent } from '../branch/addbranch/addbranch.component';
import { AddCompanyComponent } from './add-company/add-company.component';
import { LoadingService } from 'src/app/_services/loading.service';

@Component({
  selector: 'app-company-details',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './company-details.component.html',
  styleUrl: './company-details.component.scss'
})
export class CompanyDetailsComponent {
  tableHeaders = [
    // {key:'id', display:'#'},

    { key: 'company_name', display: 'Company Name' },
    { key: 'telephone1', display: 'Telephone' },
    { key: 'email', display: 'Email' },
   // { key: 'is_active', display: 'Status', condition: (item) => item.is_active === 1 ? 'Active' : 'Inactive' },
  ];

  rowBtnConfig = [

  ];
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;
  model: any = {};
  loading: boolean = false;
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  //private menuId = 10; // The ID for this menu
  public userPermissions: any = {};
  public buttonConfig: any = {};
  //title: any;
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
    //this.title = this.userPermissions.title;
    // Configure button visibility based on user permissions
    this.configureButtons();
    this.getAll();
    this.masterService.getDataList().subscribe(dataList => {
      this.dataList = dataList;
    });
  }

  getAll() {
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('company')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error fetching company data:', error);
        }
      );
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



  addNew() {
    this.modalRef = this.modalService.showStaticModal('xl', 'Add Item', AddCompanyComponent);
  }
  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('xl', 'Edit Item', AddCompanyComponent);
    this.modalRef.componentInstance.itemId = item.id;
  }


}
