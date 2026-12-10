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
import { AddIndustryComponent } from './add-industry/add-industry.component';
import { LoadingService } from 'src/app/_services/loading.service'; 



@Component({
  selector: 'app-industry',
  // standalone: true,
  // imports: [],
  templateUrl: './industry.component.html',
  styleUrl: './industry.component.scss'
})
export class IndustryComponent {
 
    rowBtnConfig = [
  
    ];
  
    tableHeaders = [
      // {key:'id', display:'#'},
  
      { key: 'name', display: 'Name' },
      { key: 'description', display: 'Description' },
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
  
      this.masterService.getIndustryDataList().subscribe(dataList => {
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
      
      this.apiService.get('industry')
          .subscribe(
              data => {
                  this.dataList = data.data;
                  this.loadingService.hide();
              },
              error => {
                  this.loadingService.hide();
                  console.error('Error fetching industries:', error);
              }
          );
  }
    addNew() {
      this.modalRef = this.modalService.showStaticModal('lg', 'Add Item', AddIndustryComponent);
    }
    editItem(item: any) {
      this.modalRef = this.modalService.showStaticModal('lg', 'Edit Item', AddIndustryComponent);
      this.modalRef.componentInstance.itemId = item;
    }
  
     
  
  }
  