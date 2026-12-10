import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { ViewcontraComponent } from './viewcontra/viewcontra.component';
// Import your contra-specific components here
// import { ViewContraComponent } from './viewcontra/viewcontra.component';
// import { AddContraComponent } from './addcontra/addcontra.component';

@Component({
  selector: 'app-contra',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './contra.component.html',
  styleUrls: ['./contra.component.scss']
})
export class ContraComponent {

  buttonConfig = {
    name: 'Add New',
    onclickevent: () => this.addNew()
  };
  
  rowBtnConfig = [
    {
      name: 'View',
      class: 'btn-info',
      onclick: (item: any) => this.viewItem(item)
    },
    // Add other buttons as needed
    // {
    //   name: 'Edit',
    //   class: 'btn-primary',
    //   onclick: (item: any) => this.editItem(item)
    // },
    // {
    //   name: 'Delete',
    //   class: 'btn-danger',
    //   onclick: (item: any) => this.deleteItem(item)
    // }
  ];

  tableHeaders = [
    { key: 'contra_no', display: 'Contra No' },
    { key: 'remarks', display: 'Name' },
    { key: 'document_date', display: 'Document Date', format: 'dateFormat' },
    { key: 'due_date', display: 'Due Date', format: 'dateFormat' },
    // Add other columns as needed for contra
  ];

  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;

  filter: any = {
    search_based_on: '',
    search: '',
    startDate: '',
    endDate: '',
    status: 'All',
    currentPage: 1,
    totalPage: 1
  };
 public userPermissions: any = {};
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private mService: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private userAccessService: UserAccessService,
    private tabService: TabService,
  ) { }

  async ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    
    await this.onFilterChanged(this.filter);
  }

  getAll() {
    this.apiService.get('contra') // Update endpoint for contra
      .subscribe(
        data => {
          this.dataList = data.data;
        });
  }

  addNew() {
    // Update component and route for contra
    this.tabService.changeMenuType("Add " + this.title, /*AddContraComponent*/ null, 'finance/contra/add', 0, this.menuId)
  }

  editItem(item: any) {
    // Update component and route for contra
    this.tabService.changeMenuType("Edit " + this.title, /*AddContraComponent*/ null, 'finance/contra/edit/' + item.id, item.id, this.menuId)
  }

   viewItem(item: any) {
    const modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'xl'
    };
    const modalRef = this.mService.open(ViewcontraComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = item.id;
  }

  cancelItem(item: any) {
    // Implement cancel functionality if needed
  }

  deleteItem(item: any): void {
    let item_id = item.id;
    this.apiService.get('contra/delete/' + item_id) // Update endpoint for contra
      .subscribe(
        data => {
          this.toastr.success(data.message, 'Success');
          console.log('Contra successfully deleted:', data);
          this.dataList = data.data;
          this.dataList = [...this.dataList];
        },
        error => {
          console.error('Error deleting item:', error);
        }
      );
  }

  onFilterChanged(filters: any): void {
    this.apiService.post('contra/search', filters) // Update endpoint for contra
      .subscribe(
        data => {
          this.dataList = data.data;
        });
  }
}