import { ChangeDetectorRef, Component, Input, NgZone, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddReconcileComponent } from './add-reconcile/add-reconcile.component';

// Import any modals if needed (e.g., ViewReconcileComponent, AddReconcileComponent)

@Component({
  selector: 'app-banking-reconcile',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './banking-reconcile.component.html',
  styleUrl: './banking-reconcile.component.scss'
})
export class BankingReconcileComponent implements OnInit {

  buttonConfig = {
    name: 'Add Reconcile',
    onclickevent: () => this.addNew()
  };

  rowBtnConfig = [
    {
      name: 'View',
      class: 'btn-info',
      onclick: (item: any) => this.viewItem(item)
    },
    // {
    //   name: 'Cancel',
    //   class: 'btn-warning',
    //   onclick: (item: any) => this.cancelItem(item)
    // }
  ];

  tableHeaders = [
    { key: 'reconcile_no', display: 'Reconcile No' },
    { key: 'gl_account.account_no', display: 'Account' },
    { key: 'statement_end_date', display: 'Statement Date', format: 'dateFormat' },
    { key: 'posting_date', display: 'Posting Date', format: 'dateFormat' },
    // { key: 'type', display: 'Type' },
    // { key: 'tran_no', display: 'Tran No' },
    // { key: 'name', display: 'Name' },
    // { key: 'memo', display: 'Memo' },
    { key: 'ending_statement_amount', display: 'Ending Amount', format: 'currency' },
  ];

  dataList: any[] = [];
  loading = false;
  //title: string = '';
  modalRef: any;
  public userPermissions: any = {};

  filter: any = {
    search_based_on: '',
    search: '',
    startDate: '',
    endDate: '',
    status: 'All',
    currentPage: 1,
    totalPage: 1
  };

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  //private menuId = 2167;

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
    private tabService: TabService
  ) { }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    //this.title = this.userPermissions.title || 'Bank Reconciliation';

    this.filter.startDate = this.apiService.getPrevMonth();
    this.filter.endDate = this.apiService.getCurrentDate();

    this.onFilterChanged(this.filter);
  }

  addNew(): void {

    this.tabService.changeMenuType('Add ' + this.title, AddReconcileComponent, 'reconcile/add', 0, this.menuId);
  }

  editItem(item: any) {
    // this.router.navigateByUrl('payments/outgoing/edit/'+item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddReconcileComponent, 'reconcile/edit/' + item.id, item.id, this.menuId)
  }

  viewItem(item: any): void {
    const modalOptions = {
      keyboard: false,
      size: 'lg'
    };
    // Replace with actual modal component
    // const modalRef = this.mService.open(/* ViewReconcileComponent */, modalOptions);
    // modalRef.componentInstance.modalRef = modalRef;
    // modalRef.componentInstance.reconcile_id = item.id;
    this.modalService.viewDocument('Bank Reconcile', item.id);
  }

  cancelItem(item: any): void {

    this.toastr.warning('Cancel functionality not yet implemented.');
  }

  onFilterChanged(filters: any): void {
    this.apiService.post('bankreconciliation/search', filters).subscribe(
      data => {
        this.dataList = data.data;
      },
      error => {
      //  this.toastr.error('Failed to load reconciliation data.', 'Error');
      }
    );
  }
}
