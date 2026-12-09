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
import { AddActivityComponent } from './add-activity/add-activity.component';
@Component({
  selector: 'app-activity',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './activity.component.html',
  styleUrl: './activity.component.scss'
})
export class ActivityComponent {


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

  tableHeaders = [
    // {key:'id', display:'#'},
    { key: 'name', display: 'Activity Name' },
    { key: 'category.name', display: 'Category' },
    { key: 'is_active', display: 'Status', condition: (item) => item.is_active == 1 ? 'Active' : 'Inactive' },
  ];
  tableData = [

  ];

  private menuId = 131; // The ID for this menu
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
    this.masterService.getActivityDataList().subscribe(dataList => {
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
  
    this.apiService.get('activity')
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
    this.modalRef = this.modalService.showStaticModal('md', 'Add Item', AddActivityComponent);
  }
  editItem(item: any) {
    // this.router.navigateByUrl('maintenance/vehicle/edit/' + item.id);
    this.modalRef = this.modalService.showStaticModal('md', 'Edit Item', AddActivityComponent);
    this.modalRef.componentInstance.itemId = item;
  }



}
