import { Component, OnInit, Input, Output, EventEmitter, ChangeDetectorRef } from '@angular/core';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { NewFinancialYearModalComponent } from '../new-financial-year-modal/new-financial-year-modal.component';

@Component({
  selector: 'app-carry-forward-target',
  templateUrl: './carry-forward-target.component.html',
  styleUrls: ['./carry-forward-target.component.scss']
})
export class CarryForwardTargetComponent implements OnInit {
  @Input('title') title: string = 'Carry Forward Employee Targets';
  @Input() initialSourceFY: string = '';
  @Output() completed: EventEmitter<any> = new EventEmitter<any>();

  sourceFinancialYear: string = '';
  targetFinancialYear: string = '';
  financialYears: string[] = [];

  // Adjustment options
  adjustmentType: 'same' | 'percentage' | 'flat' = 'same';
  adjustmentPercentage: number = 0;
  adjustmentFlatAmount: number = 0;
  overwriteExisting: boolean = false;

  // Source targets list
  sourceTargets: any[] = [];
  existingTargetEmpIds: Set<number> = new Set<number>();
  selectedEmpIds: Set<number> = new Set<number>();

  loading: boolean = false;
  submitting: boolean = false;
  selectAll: boolean = true;

  constructor(
    public activeModal: NgbActiveModal,
    private modalService: NgbModal,
    private apiService: ApiService,
    private toastr: ToastrService,
    private loadingService: LoadingService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.generateFinancialYears();
    this.initDefaultYears();
    this.loadDropdownData();
  }

  generateFinancialYears(): void {
    const today = new Date();
    const currentMonth = today.getMonth() + 1;
    const currentYear = today.getFullYear();
    const baseStartYear = currentMonth >= 4 ? currentYear : currentYear - 1;

    const list: string[] = [];
    for (let i = -3; i <= 15; i++) {
      const sy = baseStartYear + i;
      list.push(`${sy}-${sy + 1}`);
    }
    this.financialYears = list;
  }

  initDefaultYears(): void {
    const today = new Date();
    const currentMonth = today.getMonth() + 1;
    const currentYear = today.getFullYear();
    const baseStartYear = currentMonth >= 4 ? currentYear : currentYear - 1;
    const currentFY = `${baseStartYear}-${baseStartYear + 1}`;
    const nextFY = `${baseStartYear + 1}-${baseStartYear + 2}`;

    this.sourceFinancialYear = this.initialSourceFY && this.initialSourceFY !== 'All' 
      ? this.initialSourceFY 
      : currentFY;

    this.targetFinancialYear = nextFY;
  }

  loadDropdownData(): void {
    this.apiService.get('target/dropdown-data').subscribe({
      next: (res: any) => {
        if (res?.status === 'success' && res.data?.financial_years?.length > 0) {
          // Merge dynamic and DB financial years
          const set = new Set([...this.financialYears, ...res.data.financial_years]);
          this.financialYears = Array.from(set).sort((a, b) => {
            const yA = parseInt(a.split('-')[0]) || 0;
            const yB = parseInt(b.split('-')[0]) || 0;
            return yA - yB;
          });
        }
        this.fetchSourceAndTargetTargets();
      },
      error: (err: any) => {
        console.error('Error fetching dropdown data:', err);
        this.fetchSourceAndTargetTargets();
      }
    });
  }

  onSourceFYChange(): void {
    // If source FY matches target FY, increment target FY to the next available year
    const sParts = this.sourceFinancialYear.split('-');
    if (sParts.length === 2) {
      const sYear = parseInt(sParts[0]);
      if (!isNaN(sYear)) {
        this.targetFinancialYear = `${sYear + 1}-${sYear + 2}`;
      }
    }
    this.fetchSourceAndTargetTargets();
  }

  onTargetFYChange(): void {
    this.fetchTargetFYExistingTargets();
  }

  fetchSourceAndTargetTargets(): void {
    if (!this.sourceFinancialYear) return;
    this.loading = true;

    this.apiService.get(`target?financial_year=${encodeURIComponent(this.sourceFinancialYear)}`).subscribe({
      next: (res: any) => {
        this.sourceTargets = res?.data || [];
        this.selectedEmpIds.clear();
        this.sourceTargets.forEach(t => this.selectedEmpIds.add(t.employee_id));
        this.selectAll = this.sourceTargets.length > 0;
        this.fetchTargetFYExistingTargets();
      },
      error: (err: any) => {
        this.loading = false;
        console.error('Error loading source targets:', err);
        this.toastr.error('Failed to load targets for source financial year', 'Error');
        this.cdr.detectChanges();
      }
    });
  }

  fetchTargetFYExistingTargets(): void {
    if (!this.targetFinancialYear) {
      this.loading = false;
      return;
    }

    this.apiService.get(`target?financial_year=${encodeURIComponent(this.targetFinancialYear)}`).subscribe({
      next: (res: any) => {
        this.loading = false;
        const targetList = res?.data || [];
        this.existingTargetEmpIds.clear();
        targetList.forEach((t: any) => this.existingTargetEmpIds.add(t.employee_id));
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  toggleSelectAll(): void {
    if (this.selectAll) {
      this.selectedEmpIds.clear();
      this.sourceTargets.forEach(t => this.selectedEmpIds.add(t.employee_id));
    } else {
      this.selectedEmpIds.clear();
    }
  }

  toggleEmployee(empId: number): void {
    if (this.selectedEmpIds.has(empId)) {
      this.selectedEmpIds.delete(empId);
    } else {
      this.selectedEmpIds.add(empId);
    }
    this.selectAll = this.selectedEmpIds.size === this.sourceTargets.length;
  }

  isEmployeeSelected(empId: number): boolean {
    return this.selectedEmpIds.has(empId);
  }

  doesEmployeeExistInTargetFY(empId: number): boolean {
    return this.existingTargetEmpIds.has(empId);
  }

  calculateProjectedAnnual(baseAnnual: number): number {
    const val = parseFloat(baseAnnual as any) || 0;
    if (this.adjustmentType === 'percentage' && this.adjustmentPercentage) {
      const multiplier = 1 + (this.adjustmentPercentage / 100);
      return Math.round(val * multiplier);
    } else if (this.adjustmentType === 'flat' && this.adjustmentFlatAmount) {
      return Math.max(0, val + (this.adjustmentFlatAmount * 12));
    }
    return val;
  }

  calculateProjectedMonthly(baseMonthly: number): number {
    const val = parseFloat(baseMonthly as any) || 0;
    if (this.adjustmentType === 'percentage' && this.adjustmentPercentage) {
      const multiplier = 1 + (this.adjustmentPercentage / 100);
      return Math.round(val * multiplier);
    } else if (this.adjustmentType === 'flat' && this.adjustmentFlatAmount) {
      return Math.max(0, val + this.adjustmentFlatAmount);
    }
    return val;
  }

  setAdjustmentType(type: 'same' | 'percentage' | 'flat', val: number = 0): void {
    this.adjustmentType = type;
    if (type === 'percentage') {
      this.adjustmentPercentage = val;
    } else if (type === 'flat') {
      this.adjustmentFlatAmount = val;
    }
  }

  submitCarryForward(): void {
    if (!this.sourceFinancialYear || !this.targetFinancialYear) {
      this.toastr.error('Please select both Source and Target Financial Years.', 'Validation Error');
      return;
    }

    if (this.sourceFinancialYear === this.targetFinancialYear) {
      this.toastr.warning('Target Financial Year must be different from Source Financial Year.', 'Validation Warning');
      return;
    }

    if (this.selectedEmpIds.size === 0) {
      this.toastr.warning('Please select at least one employee to carry forward.', 'Validation Warning');
      return;
    }

    const payload = {
      source_financial_year: this.sourceFinancialYear,
      target_financial_year: this.targetFinancialYear,
      employee_ids: Array.from(this.selectedEmpIds),
      adjustment_type: this.adjustmentType,
      adjustment_value: this.adjustmentType === 'percentage' ? this.adjustmentPercentage : (this.adjustmentType === 'flat' ? this.adjustmentFlatAmount : 0),
      overwrite_existing: this.overwriteExisting
    };

    this.submitting = true;
    this.loadingService.show();

    this.apiService.post('target/carry-forward', payload).subscribe({
      next: (res: any) => {
        this.submitting = false;
        this.loadingService.hide();
        if (res?.status === 'success') {
          this.toastr.success(res.message || 'Targets successfully carried forward!', 'Success');
          this.completed.emit({
            success: true,
            target_financial_year: this.targetFinancialYear
          });
          this.activeModal.close({
            status: 'success',
            target_financial_year: this.targetFinancialYear
          });
        } else {
          this.toastr.error(res?.message || 'Failed to carry forward targets', 'Error');
        }
      },
      error: (err: any) => {
        this.submitting = false;
        this.loadingService.hide();
        console.error('Carry forward error:', err);
        this.toastr.error(err?.error?.message || err?.message || 'Failed to carry forward targets', 'Error');
      }
    });
  }

  openNewFinancialYearModal(): void {
    const modalRef = this.modalService.open(NewFinancialYearModalComponent, {
      size: 'lg',
      backdrop: 'static',
      centered: true
    });

    modalRef.result.then((savedFY: any) => {
      if (savedFY && savedFY.name) {
        if (!this.financialYears.includes(savedFY.name)) {
          this.financialYears.push(savedFY.name);
          this.financialYears.sort((a, b) => {
            const yA = parseInt(a.split('-')[0]) || 0;
            const yB = parseInt(b.split('-')[0]) || 0;
            return yA - yB;
          });
        }
        this.targetFinancialYear = savedFY.name;
        this.onTargetFYChange();
        this.cdr.detectChanges();
        this.toastr.success(`Destination year set to ${savedFY.name}`, 'Success');
      }
    }).catch(() => {});
  }

  close(): void {
    this.activeModal.dismiss();
  }
}
