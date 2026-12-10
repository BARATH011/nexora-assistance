
import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { LoadingService } from 'src/app/_services/loading.service';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { AddfreightComponent } from './addfreight/addfreight.component';
import { UserAccessService } from 'src/app/_services/user-access.service';

@Component({
  selector: 'app-freight-setup',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './freight-setup.component.html',
  styleUrl: './freight-setup.component.scss'
})
export class FreightSetupComponent {
  rowBtnConfig = [
  ];

  tableHeaders = [
    // {key:'id', display:'#'},
    { key: 'name', display: 'Name' },
    // {key:'revenue_account.account_no', display:'Revenue Account',  condition: (item) => item.revenue_account?.account_no+" - "+item.revenue_account?.account_name},
    // {key:'expense_account.account_no', display:'Expense Account',  condition: (item) => item.expense_account?.account_no+" - "+item.expense_account?.account_name},
    {
      key: 'company_accounts',
      display: 'Company-wise Revenue Account',
      condition: (item) => (item.company_accounts || [])
        .map(c => `${c.company_name}: ${c.revenue_account?.account_no || '-'}`)
        .join(' | ')
    },
    {
      key: 'company_expense_accounts',
      display: 'Company-wise Expense Account',
      condition: (item) => (item.company_accounts || [])
        .map(c => `${c.company_name}: ${c.expense_account?.account_no || '-'}`)
        .join(' | ')
    },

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
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService
  ) { }

  ngOnInit() {
    this.configureButtons();
    this.getAll();
    this.masterService.getDataList().subscribe(dataList => {
      this.dataList = dataList;
    });
  }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    // console.log(this.userPermissions);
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

    this.apiService.get('freightsetup')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error fetching freight setups:', error);
        }
      );
}
  addNew() {
    this.modalRef = this.modalService.showStaticModal('lg', 'Add Item', AddfreightComponent);
  }
  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('lg', 'Edit Item', AddfreightComponent);
    this.modalRef.componentInstance.itemId = item;
  }


}
