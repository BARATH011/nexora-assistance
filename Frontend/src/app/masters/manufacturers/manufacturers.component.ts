import { ChangeDetectorRef, Component, Input, NgZone, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';

import { Subject } from 'rxjs';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { AddManufactureComponent } from './add-manufacture/add-manufacture.component';
import { LoadingService } from 'src/app/_services/loading.service'; 
import { AlertService } from 'src/app/_services/alert.service';



@Component({
  selector: 'app-manufacturers',
  // standalone: true,
  // imports: [],
  templateUrl: './manufacturers.component.html',
  styleUrl: './manufacturers.component.scss'
})
export class ManufacturersComponent {


  rowBtnConfig = [

  ];

  tableHeaders = [
    // {key:'id', display:'#'},

    { key: 'name', display: 'Name' },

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
    private loadingService: LoadingService ,
      private alertService: AlertService 
  ) { }

  ngOnInit() {
    this.configureButtons();
    this.loadingService.show();
    this.getAll();

    this.masterService.getManufactureDataList().subscribe(dataList => {
      this.dataList = dataList;
      this.loadingService.hide();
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
        {
        
        name: 'Delete',
        class: 'btn-danger',
        onclick: (item: any) => this.confirmDelete(item),
    
    }
        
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

    this.apiService.get('manufacture')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error fetching manufacturers:', error);
        }
      );
}
  addNew() {
    this.modalRef = this.modalService.showStaticModal('lg', 'Add Item', AddManufactureComponent);
  }
  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('lg', 'Edit Item', AddManufactureComponent);
    this.modalRef.componentInstance.itemId = item;
  }

confirmDelete(item: any) {
  this.alertService.showConfirm(
    'Confirm Delete',
    `Are you sure you want to delete manufacturer "${item.name}"?`
  ).then((result) => {
    if (result.isConfirmed) {
      this.deleteItem(item);
    }
  });
}
  // Delete item
// Delete item
deleteItem(item: any) {
  this.loadingService.show();
  
  this.apiService.delete(`manufacture/delete/${item.id}`)
    .subscribe(
      data => {
        if (data.status === 'success') {
          this.toastr.success(data.message, 'Success');
          this.masterService.setManufactureDataList(data.data);
          this.getAll();
        } else {
          // Show error message from API in SweetAlert
          this.alertService.showAlert(
            'Cannot Delete',
            data.message || 'Error deleting manufacturer',
            'error'
          );
        }
        this.loadingService.hide();
      },
      error => {
        console.error('Error deleting manufacturer:', error);
        
        // Show error message from error object or default message
        const errorMessage = error.error?.message || 'Error deleting manufacturer';
        this.alertService.showAlert(
          'Error',
          errorMessage,
          'error'
        );
        
        this.loadingService.hide();
      }
    );
}

  ngOnDestroy(): void {

  }

}
