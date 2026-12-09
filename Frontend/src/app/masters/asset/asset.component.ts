import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';
import { TreeNode } from 'src/app/_interface/tree-node';
import { TreeNodeComponent } from 'src/app/tree-node/tree-node.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
//import { BatchesSetupComponent } from './batches-setup/batches-setup.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { AddAssetComponent } from './add-asset/add-asset.component';
import { LoadingService } from 'src/app/_services/loading.service'; 

 
@Component({
  selector: 'app-asset',
  // standalone: true,
  // imports: [],
  templateUrl: './asset.component.html',
  styleUrl: './asset.component.scss'
})
export class AssetComponent {
  
    loading = false;
    returnUrl: string | undefined;
    dataList: any = [];
    modalRef: any;
  
    rowBtnConfig = [
      // {
      //   name: 'Batch Setup',
      //   class: 'btn-primary',
      //   onclick: (item: any) => this.batchItem(item)
      // }
    ];
    // tableHeaders = ['ID', 'Item_no', 'Description', "Item Group", "Status"];
    // tableDataMap = ['id', 'item_no', 'name', "item_group_id", "is_active"];
    tableHeaders = [
      // {key:'id', display:'#'},
      { key: 'item_no', display: 'Asset No' },
      { key: 'name', display: 'Description' },
      { key: 'itemgroups.name', display: 'Asset Group' },
      { key: 'is_active', display: 'Status', condition: (item) => item.is_active === 1 ? 'Active' : 'Inactive' },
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
  
      this.apiService.get('assets')
          .subscribe(
              data => {
                  this.dataList = data.data;
                  this.loadingService.hide();
              },
              error => {
                  this.loadingService.hide();
                  console.error('Error fetching assets:', error);
              }
          );
  }
    addNew() {
      this.modalRef = this.modalService.showStaticModal('xl', 'Add Item', AddAssetComponent);
    }
    editItem(item: any) {
      this.modalRef = this.modalService.showStaticModal('xl', 'Edit Item', AddAssetComponent);
      this.modalRef.componentInstance.itemId = item;
    }
  
    batchItem(item: any) {
      this.modalRef = this.modalService.showStaticModal('xl', 'Edit Item', 'BatchesSetupComponent');
      this.modalRef.componentInstance.itemId = item;
    }
  
  
  
  }
  