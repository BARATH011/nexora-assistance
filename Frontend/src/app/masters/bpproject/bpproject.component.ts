import { ChangeDetectorRef, Component, NgZone, OnDestroy, OnInit, ViewChild, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';
import { LoadingService } from 'src/app/_services/loading.service'; 

  
import { Subject } from 'rxjs';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { AddbppComponent } from './addbpp/addbpp.component';

@Component({
  selector: 'app-bpproject',
  // standalone: true,
  // imports: [],
  templateUrl: './bpproject.component.html',
  styleUrl: './bpproject.component.scss'
})
export class BpprojectComponent implements OnDestroy, OnInit {

  rowBtnConfig = [

  ];

  tableHeaders = [
    // {key:'id', display:'#'},
    { key: 'name', display: 'Project Name' },
    { key: 'code', display: 'Project Code' },

    { key: 'is_active', display: 'Status', condition: (item) => item.is_active == 1 ? 'Active' : 'Inactive' },
  ];

  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;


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
  
    this.masterService.getProjectDataList().subscribe(dataList => {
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
    
    this.apiService.get('bpproject')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide();
        },
        error => {
          this.loadingService.hide();
          console.error('Error fetching projects:', error);
        }
      );
}
  addNew() {
    this.modalRef = this.modalService.showStaticModal('lg', 'Add Item', AddbppComponent);
  }
  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('lg', 'Edit Item', AddbppComponent);
    this.modalRef.componentInstance.itemId = item;
  }

  ngOnDestroy(): void {

  }

}
