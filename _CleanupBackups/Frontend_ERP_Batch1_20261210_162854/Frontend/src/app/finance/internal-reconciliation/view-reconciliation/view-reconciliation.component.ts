import { Component, Input, OnInit, ChangeDetectorRef } from '@angular/core';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { AlertService } from 'src/app/_services/alert.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ViewjournalComponent } from '../../journal-entry/viewjournal/viewjournal.component';

@Component({
  selector: 'app-view-reconciliation',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './view-reconciliation.component.html',
  styleUrls: ['./view-reconciliation.component.scss']
})
export class ViewReconciliationComponent implements OnInit {

  @Input() document_id: any;

  loading = false;
  cancelling = false;
  model: any = {
    id: '',
    reconcile_no: '',
    bp_type: '',
    bp_id: '',
    bp_name: '',
    reconciliation_currency: 'OMR',
    reconciliation_date: '',
    review_notes: '',
    total_reconciled: 0.000,
    total_balance_due: 0.000,
    status: '',
    items: []
  };

  constructor(
    public activeModal: NgbActiveModal,
    private mService: NgbModal,
    private apiService: ApiService,
    private toastr: ToastrService,
    private alertService: AlertService,
    private cdr: ChangeDetectorRef
  ) { }

  get isCancelled(): boolean {
    const s = (this.model?.status || '').toString().trim().toLowerCase();
    return s === 'cancelled' || s === 'canceled';
  }

  get statusLabel(): string {
    if (this.isCancelled) {
      return 'Cancelled';
    }
    return this.model?.status || 'Reconciled';
  }

  ngOnInit(): void {
    if (this.document_id) {
      this.loadReconciliation(this.document_id);
    }
  }

  loadReconciliation(id: string): void {
    this.loading = true;
    this.apiService.get(`internal-reconciliation/${id}`).subscribe(
      (res: any) => {
        if (res && res.data) {
          this.model = res.data;
        } else {
          this.toastr.error('Reconciliation record not found', 'Error');
          this.closeModal();
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      (err: any) => {
        console.error('Error loading reconciliation:', err);
        this.toastr.error('Failed to load reconciliation details.', 'Error');
        this.closeModal();
        this.loading = false;
        this.cdr.detectChanges();
      }
    );
  }

  closeModal(): void {
    this.activeModal.close();
  }

  confirmCancelReconciliation(): void {
    if (this.isCancelled) {
      this.toastr.warning('This reconciliation is already cancelled.', 'Warning');
      return;
    }

    this.alertService.showConfirm(
      'Cancel Reconciliation',
      `Are you sure you want to cancel Internal Reconciliation No. ${this.model.reconcile_no}? All reconciled values across the linked documents will be rolled back.`
    ).then((result: any) => {
      if (result && result.isConfirmed) {
        this.cancelling = true;
        this.apiService.post(`internal-reconciliation/cancelEntry/${this.model.id}`, {}).subscribe(
          (res: any) => {
            this.cancelling = false;
            if (res && res.status === 'success') {
              this.toastr.success(res.message || 'Reconciliation cancelled and documents rolled back successfully.', 'Success');
              this.model.status = 'Cancelled';
              this.activeModal.close('cancelled');
            } else {
              this.toastr.error(res?.message || 'Failed to cancel reconciliation.', 'Error');
            }
            this.cdr.detectChanges();
          },
          (err: any) => {
            this.cancelling = false;
            console.error('Error cancelling reconciliation:', err);
            this.toastr.error(err.error?.message || 'Failed to cancel reconciliation.', 'Error');
            this.cdr.detectChanges();
          }
        );
      }
    });
  }

  viewJournal(journal_id: any): void {
    const modalOptions = {
      keyboard: false,
      size: 'xl'
    };
    const modalRef = this.mService.open(ViewjournalComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = journal_id;
    
    if (this.model.bp_name) {
      modalRef.componentInstance.bp_name = this.model.bp_name;
    }
  }
}
