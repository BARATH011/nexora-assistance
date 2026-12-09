import { Component, Input, OnInit } from '@angular/core';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindJournalentryComponent } from 'src/app/finance/journal-entry/find-journalentry/find-journalentry.component';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { ModalService } from 'src/app/_services/modal.service';
import { ViewcontraComponent } from 'src/app/finance/contra/viewcontra/viewcontra.component';

@Component({
  selector: 'app-contra-report',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './contra-report.component.html',
  styleUrl: './contra-report.component.scss'
})
export class ContraReportComponent implements OnInit {

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  loading = false;
  showGuide = false;
  rows: any[] = [];
  accountList: any[] = [];
  filter: { from_date: string; to_date: string; account_id: any } = {
    from_date: '',
    to_date: '',
    account_id: null
  };

  constructor(
    private apiService: ApiService,
    private toastr: ToastrService,
    private mService: NgbModal,
    private modalService: ModalService
  ) { }

  ngOnInit() {
    const today = new Date();
    const first = new Date(today.getFullYear(), today.getMonth(), 1);
    this.filter.from_date = this.fmt(first);
    this.filter.to_date = this.fmt(today);
    this.loadAccounts();
    this.getContraReport();
  }

  loadAccounts() {
    this.apiService.get('caccount/getAllActive').subscribe({
      next: (res: any) => {
        this.accountList = res?.data || res || [];
      },
      error: (err: any) => {
        console.error('Failed to load accounts', err);
      }
    });
  }

  private fmt(d: Date): string {
    const m = ('0' + (d.getMonth() + 1)).slice(-2);
    const day = ('0' + d.getDate()).slice(-2);
    return `${d.getFullYear()}-${m}-${day}`;
  }

  openAccountModal() {
    const modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    const modalRef = this.mService.open(FindcaComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      if (item && item.id) {
        this.filter.account_id = item.id;
        if (!this.accountList.some((a: any) => a.id === item.id)) {
          this.accountList.push(item);
        }
      }
      modalRef.close();
    });
  }

  clearAccount() {
    this.filter.account_id = null;
  }

  resetFilters() {
    const today = new Date();
    const first = new Date(today.getFullYear(), today.getMonth(), 1);
    this.filter.from_date = this.fmt(first);
    this.filter.to_date = this.fmt(today);
    this.filter.account_id = null;
    this.getContraReport();
  }

  getContraReport() {
    if (!this.filter.from_date || !this.filter.to_date) {
      this.toastr.warning('Select From Date and To Date', 'Contra Report');
      return;
    }
    if (this.filter.from_date > this.filter.to_date) {
      this.toastr.warning('From Date cannot be after To Date', 'Contra Report');
      return;
    }
    this.loading = true;
    let url = `contra/getContraReport?from_date=${this.filter.from_date}&to_date=${this.filter.to_date}`;
    if (this.filter.account_id) {
      url += `&account_id=${this.filter.account_id}`;
    }
    this.apiService
      .get(url)
      .subscribe({
        next: (data: any) => {
          this.rows = (data?.data || []).map((r: any) => ({
            ...r,
            from_accounts: r.from_accounts ? JSON.parse(r.from_accounts) : [],
            to_accounts: r.to_accounts ? JSON.parse(r.to_accounts) : []
          }));
          this.loading = false;
        },
        error: () => { this.loading = false; }
      });
  }

  get grandTotal(): number {
    return this.rows.reduce((s, r) => s + (parseFloat(r.total_amount) || 0), 0);
  }

  viewDocument(row: any) {
    const docId = row.id || row.document_no;
    if (!docId) return;

    try {
      this.modalService.viewDocument('Contra', docId);
    } catch (e) {
      const modalOptions: NgbModalOptions = {
        keyboard: false,
        size: 'xl'
      };
      const modalRef = this.mService.open(ViewcontraComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.document_id = docId;
    }
  }

  openAccountLedger(acc: any) {
    if (!acc?.id) return;

    const opts: NgbModalOptions = {
      size: 'xl',
      backdrop: 'static',
      keyboard: false,
      centered: true
    };

    const modalRef = this.mService.open(FindJournalentryComponent, opts);
    modalRef.componentInstance.gl_account_id = acc.id;
  }
}
