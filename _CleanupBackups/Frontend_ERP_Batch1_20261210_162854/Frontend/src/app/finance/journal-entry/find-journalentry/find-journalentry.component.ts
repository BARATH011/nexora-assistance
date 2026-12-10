import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  NgZone,
  Output,
  QueryList,
  ElementRef,
  ViewChildren
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
@Component({
  selector: 'app-find-journalentry',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './find-journalentry.component.html',
  styleUrl: './find-journalentry.component.scss'
})
export class FindJournalentryComponent {

  // ── Table headers matching the GL ledger query output ─────────────
  tableHeaders = [
    { key: 'Document Date', display: 'Document Date', format: 'dateFormat' },
    { key: 'Posting Date', display: 'Posting Date', format: 'dateFormat' },
    { key: 'Trans No',               display: 'Trans No(Journal No)'                 },
    { key: 'Origin',                 display: 'Origin'                   },
    { key: 'Origin No',              display: 'Origin No'                },
    { key: 'Offset Account',         display: 'Offset Account'           },
    
    // { key: 'C/D (LC)',               display: 'C/D (LC)',      format: 'numberFormat' },
   
    { key: 'Debit (LC)',             display: 'Debit (LC)',    format: 'numberFormat' },
    { key: 'Credit (LC)',            display: 'Credit (LC)',   format: 'numberFormat' },
     { key: 'Cumulative Balance (LC)', display: 'Cumulative Balance (LC)', format: 'numberFormat' },
    { key: 'BP/Account Code',        display: 'BP/Account Code'          },
    { key: 'Header Remarks',                display: 'Remarks'                  },
  ];

  loading     = false;
  title       = 'G/L Account Ledger';

  ledgerList:  any[] = [];
  accountNo:   string = '';
  accountName: string = '';
  fromDate: string = '';
  toDate: string = '';
ledgerType: 'BP' | 'GL' = 'BP';
selectedBP: any = null;

bpAccounts: any[] = [];

selectedBPAccountId: any = '';

selectedBPAccountNo: string = '';
selectedBPAccountName: string = '';

selectedGLAccountId: any = '';
selectedGLAccountNo: string = '';
selectedGLAccountName: string = '';

  // ── Input: gl_account_id passed from addca when eye icon clicked ──
  @Input() gl_account_id?: any;
  @Input() bp_id?:       any;
  @Input() bp_type?:     any;
  @Input() modalRef?:       any;

  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();

  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;

  constructor(
    private route:         ActivatedRoute,
    private router:        Router,
    private modal:         NgbModal,
    private modalService:  ModalService,
    private apiService:    ApiService,
    private cdr:           ChangeDetectorRef,
    private zone:          NgZone,
    private toastr:        ToastrService,
    private masterService: MasterdataService,
    public  activeModal:   NgbActiveModal
  ) {}

  ngOnInit(): void {
    if (this.gl_account_id) {
      this.getLedger(this.gl_account_id, this.bp_id, this.bp_type);
    }
  }

  // ── Load GL ledger for the given account id ───────────────────────
  getLedger(accountId: any, bpId: any, bpType: any): void {
    this.loading = true;
    
    // Build URL with query parameters
 let url = `journalentry/ledger/${accountId}`;

if (this.ledgerType === 'BP') {

  if (bpId) {
    url += `?bp_id=${bpId}`;
  }

  if (bpType) {
    url += `${url.includes('?') ? '&' : '?'}bp_type=${bpType}`;
  }

}
if (this.fromDate) {
  url += `${url.includes('?') ? '&' : '?'}from_date=${this.fromDate}`;
}

if (this.toDate) {
  url += `${url.includes('?') ? '&' : '?'}to_date=${this.toDate}`;
}
    
    // Make API call with URL string
    this.apiService.get(url).subscribe({
      next: (data: any) => {
        this.loading     = false;
        // this.ledgerList  = data.data?.records  || [];
        this.ledgerList = (data.data?.records || []).sort((a: any, b: any) =>
          new Date(a['Document Date']).getTime() - new Date(b['Document Date']).getTime()
        );
        this.accountNo = data.data?.account_no || '';
        this.accountName = data.data?.account_name || '';
        
        console.log('Ledger loaded:', {
          accountNo: this.accountNo,
          accountName: this.accountName,
          recordCount: this.ledgerList.length
        });
      },
      error: (err: any) => {
        this.loading = false;
        this.toastr.error('Failed to load BP ledger', 'Error');
        console.error(err);
      }
    });
  }

  // ── Close modal ───────────────────────────────────────────────────
  closeModal(): void {
    this.activeModal.close();
  }
  openBPModal() {

  const modalOptions: NgbModalOptions = {
    keyboard: false,
    size: 'lg'
  };

  const modalRef = this.modal.open(
    FindpartnerComponent,
    modalOptions
  );

  modalRef.componentInstance.partner_type = 'Customer';

  modalRef.componentInstance.selectedWarehouse.subscribe(
    (bp: any) => {

      this.selectedBP = bp;

      this.loadBPAccounts(bp);

      modalRef.close();
    }
  );
}
loadBPAccounts(bp: any) {

  this.bpAccounts = [];

  if (bp.accounts_receivable_id) {

    this.bpAccounts.push({
      id: bp.accounts_receivable_id,
      account_no: '126100',
      account_name: 'Trade Debtors'
    });

  }

  if (bp.accounts_downpayment_id) {

    this.bpAccounts.push({
      id: bp.accounts_downpayment_id,
      account_no: '128101',
      account_name: 'Prepayments'
    });

  }

  // ADD THIS AT THE VERY END
  console.log('BP Accounts Loaded:', this.bpAccounts);

}
onBPAccountChange() {

  const acc = this.bpAccounts.find(
    x => x.id == this.selectedBPAccountId
  );

  if (!acc) return;

  this.selectedBPAccountNo = acc.account_no;

  this.selectedBPAccountName = acc.account_name;

  // ADD THESE 4 LINES HERE
  console.log('Selected BP:', this.selectedBP);
  console.log('Selected Account:', acc);
  console.log('Account ID sent to API:', acc.id);
  console.log('BP ID sent to API:', this.selectedBP?.id);

  this.getLedger(
    acc.id,
    this.selectedBP?.id,
    this.bp_type
  );

}
openGLModal() {

  const modalOptions: NgbModalOptions = {
    keyboard: false,
    size: 'lg'
  };

  const modalRef = this.modal.open(
    FindcaComponent,
    modalOptions
  );

  modalRef.componentInstance.selectedWarehouse.subscribe(
    (acc: any) => {

      this.selectedGLAccountId = acc.id;

      this.selectedGLAccountNo = acc.account_no;

      this.selectedGLAccountName = acc.account_name;

      this.getLedger(
        acc.id,
        null,
        null
      );

      modalRef.close();
    }
  );

}
onTypeChange(): void {

  this.ledgerList = [];

  this.getLedger(
    this.gl_account_id,
    this.bp_id,
    this.bp_type
  );

}
applyFilter(): void {

  if (this.ledgerType === 'BP') {

    this.getLedger(
      this.selectedBPAccountId,
      this.selectedBP?.id,
      this.bp_type
    );

  } else if (this.ledgerType === 'GL') {

    this.getLedger(
      this.selectedGLAccountId,
      null,
      null
    );

  }

}
}
