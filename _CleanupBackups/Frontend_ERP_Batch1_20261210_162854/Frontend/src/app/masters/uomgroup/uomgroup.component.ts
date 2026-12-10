import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { LoadingService } from 'src/app/_services/loading.service';
import { ToastrService } from 'ngx-toastr';
import { AdduomgroupComponent } from './adduomgroup/adduomgroup.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';

@Component({
  selector: 'app-uomgroup',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './uomgroup.component.html',
  styleUrl: './uomgroup.component.scss'
})
export class UomgroupComponent {

  rowBtnConfig = [
  ];

  tableHeaders = [
    // {key:'id', display:'#'},
    { key: 'name', display: 'UoM Group Name' },
    { key: 'is_active', display: 'Status', condition: (item) => item.is_active === 1 ? 'Active' : 'Inactive' },
  ];
  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;
  //private menuId = 16; // The ID for this menu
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
    private userAccessService: UserAccessService,
    private masterService: MasterdataService,
    private loadingService: LoadingService
  ) { }

  ngOnInit() {
    this.configureButtons();

    this.getAll();

    this.masterService.getUomDataList().subscribe(dataList => {
      this.dataList = dataList;
    });
  }


  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    //console.log(this.userPermissions);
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

    this.apiService.get('uomgroup')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error fetching UoM groups:', error);
        }
      );
  }
  addNew() {
    this.modalRef = this.modalService.showStaticModal('md', 'Add Item', AdduomgroupComponent);
  }
  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('md', 'Edit Item', AdduomgroupComponent);
    this.modalRef.componentInstance.itemId = item;
  }

  // saveItem(model: any){
  //   this.zone.run(() => {
  //   this.apiService.post('uomgroup/add', {name:model.name})
  //   .subscribe(
  //       data => {
  //         if(data.status == "success")
  //         {    
  //           this.toastr.success(data.message, 'Success');
  //          // this.getAll();
  //          this.dataList = data.data;
  //          this.cdr.detectChanges();
  //          console.log('this.dataList:'+JSON.stringify(this.dataList));
  //         this.modalService.close();


  //         }
  //         else{
  //           this.toastr.success(data.message, 'Error');
  //         }
  //       });
  //     });
  //  }

  //  updateItem(model: any){

  //   let itemId = model.id;
  //   this.apiService.post('uomgroup/update/'+itemId, {name:model.name})
  //   .subscribe(
  //       data => {
  //         if(data.status == "success")
  //         {    
  //           this.toastr.success(data.message, 'Success');
  //          //this.branchList = data.data;
  //          //this.getAll();
  //          this.cdr.detectChanges();
  //         // console.log('this.branchList:'+JSON.stringify(this.branchList));

  //          this.modalService.close();

  //         }else{
  //           this.toastr.success(data.message, 'Error');
  //         }
  //       });
  //  }
}
