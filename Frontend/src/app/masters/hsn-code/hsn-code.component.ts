import { Component, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { AddHsnCodeComponent } from './add-hsn-code/add-hsn-code.component';

@Component({
  selector: 'app-hsn-code',
  templateUrl: './hsn-code.component.html',
  styleUrl: './hsn-code.component.scss'
})
export class HsnCodeComponent {
  rowBtnConfig = [];
  
  tableHeaders = [
    { key: 'hsn_code', display: 'HSN Code' },
    { key: 'hsn_description', display: 'HSN Description' },
    { key: 'is_active', display: 'Status', condition: (item) => item.is_active === 1 ? 'Active' : 'Inactive' },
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
    private toastr: ToastrService,
    private userAccessService: UserAccessService,
    private masterService: MasterdataService,
    private loadingService: LoadingService
  ) { }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title;
    
    // Configure buttons based on user permissions
    this.configureButtons();
    
    // Load data
    this.getAll();
    
    // Subscribe to data changes
    this.masterService.getHsnCodeDataList().subscribe(dataList => {
      this.dataList = dataList;
    });
  }

  configureButtons() {
    console.log(this.userPermissions);
    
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
        }
      ];
    }
  }

  getAll() {
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('hsn-code')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error fetching HSN codes:', error);
        }
      );
  }
  
  addNew() {
    this.modalRef = this.modalService.showStaticModal('md', 'Add HSN Code', AddHsnCodeComponent);
  }
  
  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('md', 'Edit HSN Code', AddHsnCodeComponent);
    this.modalRef.componentInstance.itemId = item;
  }
}