import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';

import { AddvendorComponent } from './addvendor/addvendor.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service'; 

  
@Component({
  selector: 'app-approved-vendor',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './approved-vendor.component.html',
  styleUrl: './approved-vendor.component.scss'
})
export class ApprovedVendorComponent {

  
  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;
  
  rowBtnConfig = [
  ];
  // tableHeaders = ['ID', 'Item_no', 'Description', "Item Group", "Status"];
  // tableDataMap = ['id', 'item_no', 'name', "item_group_id", "is_active"];
  tableHeaders = [ 
      {key:'type', display:'Type'},
      {key:'locations.name', display:'Location'},
    {key:'party.code', display:'Party ID'},
    {key:'party_name', display:'Party Name'},
    {key:'preferedBy.first_name', display:'Prefered By'},
    {key:'is_active', display:'Status', condition: (item) => item.is_active === 1 ? 'Active' : 'Inactive'},
  ];
  tableData = [
    
  ];

 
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
    private modalService : ModalService,
    private apiService : ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService
      ) { }
    
      ngOnInit() {
        this.configureButtons();
        this.loadingService.show();
        this.getAll();
        this.masterService.getDataList().subscribe(dataList => {
            this.dataList = dataList;
            this.loadingService.hide();
        });
    }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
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

  getAll() {
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('approvedvendor')
        .subscribe(
            data => {
                this.dataList = data.data;
                this.loading = false;
                this.loadingService.hide();
            },
            error => {
                this.loading = false;
                this.loadingService.hide();
                console.error('Error fetching approved vendors:', error);
            }
        );
}
  addNew(){
    this.modalRef =  this.modalService.showStaticModal('xl','Add Item', AddvendorComponent);
  }
  editItem(item: any){
     
    this.modalRef =  this.modalService.showStaticModal('xl','Edit Item', AddvendorComponent);
    this.modalRef.componentInstance.itemId = item; 
  }

  


    
}
