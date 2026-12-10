import { ChangeDetectorRef, Component, Inject, Input, NgZone, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
//import { AddbranchComponent } from './addbranch/addbranch.component';
import { ToastrService } from 'ngx-toastr';
import { DataTableDirective, DataTablesModule } from 'angular-datatables';
import { Subject } from 'rxjs';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { AddIncoTermsComponent } from './add-inco-terms/add-inco-terms.component';
import { TabService } from 'src/app/_services/tab.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';


@Component({
  selector: 'app-inco-terms',
  // standalone: true,
  // imports: [],
  templateUrl: './inco-terms.component.html',
  styleUrl: './inco-terms.component.scss'
})
export class IncoTermsComponent {

  rowBtnConfig = [

  ];

  tableHeaders = [
    // {key:'id', display:'#'},
    {key:'id', display:'Branch Code'},
    {key:'inco_terms', display:'Inco Term Name'},

  //  {key:'is_active', display:'Status', condition: (item) => item.is_active === 1 ? 'Active' : 'Inactive'},
  ];

  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef : any;
  dtOptions: DataTablesModule = {};
  dtTrigger: Subject<any> = new Subject();

  public userPermissions: any = {};
  public buttonConfig:any = {};
  //@Input('state') tabState :any;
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
    private loadingService: LoadingService,
        public tabService: TabService,
          private warehouseService: WarehouseService,

  //  @Inject('tabState') private tabState: any
  ) {
   // console.log(this.tabState);
    }
ngOnInit() {
 this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
 console.log(this.userPermissions);
 // Configure button visibility based on user permissions
 this.configureButtons();

    this.getBranch();

     this.warehouseService.getIncoTermsDataList().subscribe(dataList => {
        this.dataList = dataList;
        this.loadingService.hide();
    });
  }


configureButtons() {
  console.log(this.userPermissions);
  // Configure the Add New button
  if(this.userPermissions?.is_addnew)
  {
    this.buttonConfig = {
      name: 'Add New',
      onclickevent: () => this.addNew(),

    };
  }


 // Configure row actions like Edit and Delete
 if(this.userPermissions?.is_edit)
  {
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
 getBranch() {
  this.loading = true;
  this.loadingService.show();

  this.apiService.get('incoterms')
      .subscribe(
          data => {
              this.dataList = data.data;
              this.loading = false;
              this.loadingService.hide();
          },
          error => {
              this.loading = false;
              this.loadingService.hide();
              console.error('Error fetching branches:', error);
          }
      );
}



  addNew(){

      this.tabService.changeMenuType("Add " + this.title, AddIncoTermsComponent, 'masters/inco-terms/add', 0, this.menuId)


    //this.modalRef =  this.modalService.showStaticModal('md','Add '+this.title, AddIncoTermsComponent);
  }
  editItem(item: any){

      this.tabService.changeMenuType("Edit " + this.title, AddIncoTermsComponent, 'masters/inco-terms/edit/' + item.id, item.id, this.menuId)


    // this.modalRef =  this.modalService.showStaticModal('md','Edit '+this.title, AddIncoTermsComponent);
    // this.modalRef.componentInstance.itemId = item;
  }

   ngOnDestroy(): void {
    this.dtTrigger.unsubscribe();
  }

}
