import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { LoadingService } from 'src/app/_services/loading.service';

import { ToastrService } from 'ngx-toastr';
import { AddmachineComponent } from './addmachine/addmachine.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
@Component({
  selector: 'app-machines',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './machines.component.html',
  styleUrl: './machines.component.scss'
})
export class MachinesComponent {

  // buttonConfig = {
  //   name: 'Add New',
  //   onclickevent: () => this.addNew()
  // };
  rowBtnConfig = [
    {
      name: 'Edit',
      class: 'btn-primary',
      onclick: (item: any) => this.editItem(item)
    }
  ];

  tableHeaders = [
    // {key:'id', display:'#'},
    { key: 'item_no', display: 'Item No' },
    { key: 'description', display: 'Description' },
    { key: 'machine_category', display: 'Category' },
    { key: 'type', display: 'Type' },
    { key: 'status', display: 'Status', condition: (item) => item.status == 1 ? 'Active' : (item.status == 2 ? 'Inactive' : 'Under Maintenance') },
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
  options: { excel: boolean; title: any; };
  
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
    this.options = { excel: true, title: this.title};
    this.getAll();
    this.masterService.getMachineDataList().subscribe(dataList => {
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


 
  addNew() {
    this.modalRef = this.modalService.showStaticModal('xl', 'Add '+this.title, AddmachineComponent);
  }
  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('xl', 'Edit '+this.title, AddmachineComponent);
    this.modalRef.componentInstance.itemId = item;
  }

  getAll() {
    this.loadingService.show(); 
  
    this.apiService.get('machine')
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
  
  saveItem(model: any) {
    this.loadingService.show();
  
    this.zone.run(() => {
      this.apiService.post('machine/add', { name: model.name })
        .subscribe(
          data => {
            this.loadingService.hide(); 
  
            if (data.status == "success") {
              this.toastr.success(data.message, 'Success');
              this.dataList = data.data;
              this.cdr.detectChanges();
              this.modalService.close();
            } else {
              this.toastr.error(data.message, 'Error');
            }
          },
          error => {
            this.loadingService.hide(); 
            console.error('Error saving item:', error);
          }
        );
    });
  }
  
  updateItem(model: any) {
    let itemId = model.id;
    this.loadingService.show(); 
  
    this.apiService.post(`machine/update/${itemId}`, { name: model.name })
      .subscribe(
        data => {
          this.loadingService.hide(); 
  
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.cdr.detectChanges();
            this.modalService.close();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error => {
          this.loadingService.hide(); 
          console.error('Error updating item:', error);
        }
      );
  }
  
}
