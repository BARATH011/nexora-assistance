import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';
import { TreeNode } from 'src/app/_interface/tree-node';
import { TreeNodeComponent } from 'src/app/tree-node/tree-node.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { LoadingService } from 'src/app/_services/loading.service';

import { UserAccessService } from 'src/app/_services/user-access.service';
import { AddCategoryComponent } from './add-category/add-category.component';

@Component({
  selector: 'app-category',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './category.component.html',
  styleUrl: './category.component.scss'
})
export class CategoryComponent {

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
    // { key: 'type', display: 'Type' },
    { key: 'name', display: 'Category Name' },

    { key: 'is_active', display: 'Status', condition: (item) => item.is_active == 1 ? 'Active' : 'Inactive' },
  ];
  tableData = [

  ];

  private menuId = 130; // The ID for this menu
  public userPermissions: any = {};
  public buttonConfig: any = {};
  title: any;

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;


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
    //    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    //  console.log(this.userPermissions);
    // Configure button visibility based on user permissions
    this.configureButtons();


    this.getAll();
    this.masterService.getVCategoryDataList().subscribe(dataList => {
      this.dataList = dataList;
    });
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
          disabled: (item:any) => (item.id == 1)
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
  
    this.apiService.get('vehiclecategory')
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
  
  addNew() {
    // this.router.navigateByUrl('maintenance/vehicle/add');
    this.modalRef = this.modalService.showStaticModal('md', 'Add Item', AddCategoryComponent);
  }
  editItem(item: any) {
    // this.router.navigateByUrl('maintenance/vehicle/edit/' + item.id);
    this.modalRef = this.modalService.showStaticModal('md', 'Edit Item', AddCategoryComponent);
    this.modalRef.componentInstance.itemId = item;
  }



}
