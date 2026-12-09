import { ChangeDetectorRef, Component, NgZone, OnInit, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { AlertService } from 'src/app/_services/alert.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddReconciliationComponent } from './add-reconciliation/add-reconciliation.component';
import { ViewReconciliationComponent } from './view-reconciliation/view-reconciliation.component';
import { ReconciliationHandoffService } from 'src/app/_services/reconciliation-handoff.service';
import { BpViewHandoffService } from 'src/app/_services/bp-view-handoff.service';
import { AddpartnerComponent } from 'src/app/masters/businesspartner/addpartner/addpartner.component';

@Component({
  selector: 'app-internal-reconciliation',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './internal-reconciliation.component.html',
  styleUrls: ['./internal-reconciliation.component.scss']
})
export class InternalReconciliationComponent implements OnInit {

  buttonConfig = {
    name: 'Add Reconciliation',
    onclickevent: () => this.addNew()
  };

  rowBtnConfig = [
    {
      name: 'View',
      class: 'btn-info',
      onclick: (item: any) => this.viewItem(item)
    },
    {
      name: 'Cancel',
      class: 'btn-danger',
      disabled: (item: any) => item.status === 'Cancelled',
      onclick: (item: any) => this.cancelItem(item)
    }
  ];

  tableHeaders = [
    { key: 'reconcile_no', display: 'Reconcile No' },
    {
      key: 'bp_name',
      display: 'BP Name',
      format: 'codeIconName',
      getCode: (item: any) => item.customer_code || item.bp_code,
      getName: (item: any) => item.bp_name || item.name,
      onclick: (item: any) => this.viewCustomerHistory(item),
    },
    { key: 'reconciliation_date', display: 'Reconciliation Date', format: 'dateFormat' },
    { key: 'reconciliation_currency', display: 'Currency' },
    { key: 'total_reconciled', display: 'Total Reconciled', format: 'currency' },
    { key: 'status', display: 'Status' }
  ];

  dataList: any[] = [];
  loading = false;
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

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private mService: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private alertService: AlertService,
    private userAccessService: UserAccessService,
    private tabService: TabService,
    private bpViewHandoff: BpViewHandoffService,
   
  ) { }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.filter.startDate = this.apiService.getPrevMonth();
    this.filter.endDate = this.apiService.getCurrentDate();
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    this.apiService.post('internal-reconciliation/search', this.filter).subscribe(
      (res: any) => {
        if (res && res.data) {
          this.dataList = res.data;
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      (err: any) => {
        console.error('Error fetching internal reconciliations:', err);
        this.loading = false;
        this.cdr.detectChanges();
      }
    );
  }

  addNew(): void {
    console.log("this.menuId", this.menuId);
    
    const defaultTitle = this.title || 'Internal Reconciliation';
    this.tabService.changeMenuType(
      'Add ' + defaultTitle,
      AddReconciliationComponent,
      'finance/internal-reconciliation/add',
      0,
      this.menuId
    );
  }

  viewItem(item: any): void {
    const modalOptions = {
      keyboard: false,
      size: 'xl' as any
    };
    const modalRef = this.mService.open(ViewReconciliationComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = item.id;
    modalRef.result.then(
      () => this.loadData(),
      () => this.loadData()
    );
  }

  cancelItem(item: any): void {
    if (item.status === 'Cancelled') {
      this.toastr.warning('This reconciliation is already cancelled.', 'Warning');
      return;
    }
    this.alertService.showConfirm(
      'Cancel Reconciliation',
      `Are you sure you want to cancel Internal Reconciliation No. ${item.reconcile_no}? All reconciled values across the linked documents will be rolled back.`
    ).then((result: any) => {
      if (result && result.isConfirmed) {
        this.loading = true;
        this.apiService.post(`internal-reconciliation/cancelEntry/${item.id}`, {}).subscribe(
          (res: any) => {
            if (res && res.status === 'success') {
              this.toastr.success(res.message || 'Reconciliation cancelled successfully.', 'Success');
              this.loadData();
            } else {
              this.toastr.error(res?.message || 'Failed to cancel reconciliation.', 'Error');
              this.loading = false;
              this.cdr.detectChanges();
            }
          },
          (err: any) => {
            console.error('Error cancelling reconciliation:', err);
            this.toastr.error(err.error?.message || 'Failed to cancel reconciliation.', 'Error');
            this.loading = false;
            this.cdr.detectChanges();
          }
        );
      }
    });
  }

  onFilterChanged(filters: any): void {
    this.filter = { ...this.filter, ...filters };
    this.loadData();
  }
  viewCustomerHistory(item: any): void {
    if (item.bp_type === 'Account') return;
    const bpId = item.customer_id || item.bp_id;
    if (!bpId) return;

    this.bpViewHandoff.set({
      bp_id: bpId,
      openTab: 'history'
    });

    this.tabService.changeMenuType(
      'Edit Business Partner',
      AddpartnerComponent,
      'masters/businesspartner/edit',
      bpId,
      18
    );
  }

}
