import { Component, OnInit, Input, Output, EventEmitter } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { LoadingService } from 'src/app/_services/loading.service';

@Component({
  selector: 'app-new-financial-year-modal',
  templateUrl: './new-financial-year-modal.component.html',
  styleUrls: ['./new-financial-year-modal.component.scss']
})
export class NewFinancialYearModalComponent implements OnInit {
  @Input('title') title: string = 'New Financial Year';
  @Input() initialStartDate: string = '';
  @Input() initialEndDate: string = '';
  @Output() saved: EventEmitter<any> = new EventEmitter<any>();

  model: any = {
    name: '',
    start_date: '',
    end_date: '',
    status: 'Active'
  };

  loading: boolean = false;

  existingRecords: any[] = [];

  constructor(
    public activeModal: NgbActiveModal,
    private apiService: ApiService,
    private toastr: ToastrService,
    private loadingService: LoadingService
  ) {}

  ngOnInit(): void {
    this.loadExistingFinancialYears();

    if (this.initialStartDate) {
      this.model.start_date = this.initialStartDate;
    } else {
      const today = new Date();
      const currentYear = today.getMonth() + 1 >= 4 ? today.getFullYear() : today.getFullYear() - 1;
      this.model.start_date = `${currentYear}-04-01`;
    }

    if (this.initialEndDate) {
      this.model.end_date = this.initialEndDate;
    } else {
      const sYear = parseInt(this.model.start_date.split('-')[0]) || new Date().getFullYear();
      this.model.end_date = `${sYear + 1}-03-31`;
    }

    this.autoGenerateName();
  }

  loadExistingFinancialYears(): void {
    this.apiService.get('target/financial-years').subscribe({
      next: (res: any) => {
        if (res?.status === 'success' && res.data) {
          this.existingRecords = res.data;
        }
      },
      error: () => {}
    });
  }

  onNameChange(): void {
    const val = (this.model.name || '').trim();
    if (!val) return;

    // 1. Check if matches an existing financial year record from database
    const matched = this.existingRecords.find(r => r.name.toLowerCase() === val.toLowerCase());
    if (matched) {
      if (matched.start_date) this.model.start_date = matched.start_date.substring(0, 10);
      if (matched.end_date) this.model.end_date = matched.end_date.substring(0, 10);
      if (matched.is_active !== undefined) {
        this.model.status = matched.is_active === 1 ? 'Active' : 'Inactive';
      }
      return;
    }

    // 2. Parse 4-digit start and end years (e.g. 2027-2028, 2027/2028, 2027 - 2028)
    const matchFull = val.match(/(\d{4})\s*[-/]\s*(\d{4})/);
    if (matchFull) {
      const startYear = parseInt(matchFull[1]);
      const endYear = parseInt(matchFull[2]);
      if (!isNaN(startYear) && !isNaN(endYear)) {
        this.model.start_date = `${startYear}-04-01`;
        this.model.end_date = `${endYear}-03-31`;
        return;
      }
    }

    // 3. Parse 4-digit start and 2-digit end year (e.g. 2027-28)
    const matchShort = val.match(/(\d{4})\s*[-/]\s*(\d{2})$/);
    if (matchShort) {
      const startYear = parseInt(matchShort[1]);
      const century = Math.floor(startYear / 100) * 100;
      const endYear = century + parseInt(matchShort[2]);
      if (!isNaN(startYear) && !isNaN(endYear)) {
        this.model.start_date = `${startYear}-04-01`;
        this.model.end_date = `${endYear}-03-31`;
        return;
      }
    }

    // 4. Parse single 4-digit year (e.g. 2027)
    const matchSingle = val.match(/^(\d{4})$/);
    if (matchSingle) {
      const startYear = parseInt(matchSingle[1]);
      if (!isNaN(startYear) && startYear >= 1900 && startYear <= 2100) {
        this.model.start_date = `${startYear}-04-01`;
        this.model.end_date = `${startYear + 1}-03-31`;
        return;
      }
    }
  }

  onStartDateChange(): void {
    if (this.model.start_date) {
      const parts = this.model.start_date.split('-');
      if (parts.length === 3) {
        const sYear = parseInt(parts[0]);
        if (!isNaN(sYear)) {
          // Default to 1 full fiscal year
          this.model.end_date = `${sYear + 1}-03-31`;
        }
      }
      this.autoGenerateName();
    }
  }

  onEndDateChange(): void {
    this.autoGenerateName();
  }

  autoGenerateName(): void {
    if (this.model.start_date && this.model.end_date) {
      const sYear = this.model.start_date.split('-')[0];
      const eYear = this.model.end_date.split('-')[0];
      if (sYear && eYear) {
        this.model.name = sYear === eYear ? sYear : `${sYear}-${eYear}`;
      }
    }
  }

  saveFinancialYear(): void {
    if (!this.model.name || !this.model.name.trim()) {
      this.toastr.error('Financial Year Name is required.', 'Validation Error');
      return;
    }

    if (!this.model.start_date) {
      this.toastr.error('Start Date is required.', 'Validation Error');
      return;
    }

    if (!this.model.end_date) {
      this.toastr.error('End Date is required.', 'Validation Error');
      return;
    }

    if (new Date(this.model.start_date) > new Date(this.model.end_date)) {
      this.toastr.error('End Date cannot be earlier than Start Date.', 'Validation Error');
      return;
    }

    const payload = {
      name: this.model.name.trim(),
      start_date: this.model.start_date,
      end_date: this.model.end_date,
      is_active: this.model.status === 'Active' ? 1 : 0
    };

    this.loading = true;
    this.loadingService.show();

    this.apiService.post('target/financial-years', payload).subscribe({
      next: (res: any) => {
        this.loading = false;
        this.loadingService.hide();
        if (res?.status === 'success') {
          this.toastr.success('Financial Year saved successfully', 'Success');
          this.saved.emit(res.item);
          this.activeModal.close(res.item || payload);
        } else {
          this.toastr.error(res?.message || 'Failed to save financial year', 'Error');
        }
      },
      error: (err: any) => {
        this.loading = false;
        this.loadingService.hide();
        console.error('Error saving financial year:', err);
        this.toastr.error(err?.error?.message || err?.message || 'Failed to save financial year', 'Error');
      }
    });
  }

  cancel(): void {
    this.activeModal.dismiss();
  }
}
