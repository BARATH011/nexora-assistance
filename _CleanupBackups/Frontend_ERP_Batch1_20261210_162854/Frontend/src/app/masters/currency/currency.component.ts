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
import { AddcurrencyComponent } from './addcurrency/addcurrency.component';
import { LoadingService } from 'src/app/_services/loading.service'; 

 


@Component({
  selector: 'app-currency',
  // standalone: true,
  // imports: [],
  templateUrl: './currency.component.html',
  styleUrl: './currency.component.scss'
})
export class CurrencyComponent {


  rowBtnConfig = [

  ];

  tableHeaders = [
    // {key:'id', display:'#'},

    { key: 'name', display: 'Name' },
    { key: 'code', display: 'Symbol' },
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

    // Configure button visibility based on user permissions
    this.configureButtons();

    this.getAll();

    this.masterService.getCurrencyDataList().subscribe(dataList => {
      this.dataList = dataList;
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
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('currency')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error fetching currencies:', error);
        }
      );
}
  addNew() {
    this.modalRef = this.modalService.showStaticModal('md', 'Add Item', AddcurrencyComponent);
  }
  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('md', 'Edit Item', AddcurrencyComponent);
    this.modalRef.componentInstance.itemId = item;
  }

  ngOnDestroy(): void {

  }

}
