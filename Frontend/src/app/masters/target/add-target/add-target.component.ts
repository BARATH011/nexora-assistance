import { Component, OnInit, Input, Output, EventEmitter, ChangeDetectorRef, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { TabService } from 'src/app/_services/tab.service';
import { NewFinancialYearModalComponent } from '../new-financial-year-modal/new-financial-year-modal.component';

@Component({
  selector: 'app-add-target',
  templateUrl: './add-target.component.html',
  styleUrls: ['./add-target.component.scss']
})
export class AddTargetComponent implements OnInit {
  @ViewChild('targetForm') targetForm!: NgForm;

  @Input() itemId: any;
  @Input() targetItem: any;
  @Input('title') title: string = 'Set Employee Target';
  @Output() targetSaved: EventEmitter<any> = new EventEmitter<any>();

  btnName: string = 'Save Target';
  editMode: boolean = false;
  loading: boolean = false;

  financialYears: string[] = [];
  financialYearRecords: any[] = [];
  selectedQuickFY: string = '';
  employeeList: any[] = [];
  selectedEmployeeObj: any = null;

  // Base monthly target for quick uniform fill
  defaultMonthlyTarget: number = 0;

  // Form model
  model: any = {
    id: null,
    financial_year: '',
    start_date: '',
    end_date: '',
    employee_id: '',
    monthly_target: 0,
    apr_target: 0,
    may_target: 0,
    jun_target: 0,
    jul_target: 0,
    aug_target: 0,
    sep_target: 0,
    oct_target: 0,
    nov_target: 0,
    dec_target: 0,
    jan_target: 0,
    feb_target: 0,
    mar_target: 0,
    annual_target: 0,
    remarks: '',
    is_active: 1
  };

  // Quarter totals for live visual feedback
  q1Total: number = 0;
  q2Total: number = 0;
  q3Total: number = 0;
  q4Total: number = 0;
  averageMonthly: number = 0;

  constructor(
    public activeModal: NgbActiveModal,
    private modalService: NgbModal,
    private apiService: ApiService,
    private toastr: ToastrService,
    private loadingService: LoadingService,
    private route: ActivatedRoute,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private tabService: TabService
  ) {}

  ngOnInit(): void {
    // Check if opened via route params
    if (!this.itemId) {
      this.route.params.subscribe(params => {
        if (params['id']) {
          this.itemId = params['id'];
        }
      });
    }

    this.loadDropdownData();
  }

  isCustomFY: boolean = false;

  toggleCustomFY(): void {
    this.isCustomFY = !this.isCustomFY;
  }

  generateFinancialYears(): string[] {
    const today = new Date();
    const currentMonth = today.getMonth() + 1;
    const currentYear = today.getFullYear();
    const baseStartYear = currentMonth >= 4 ? currentYear : currentYear - 1;

    const list: string[] = [];
    for (let i = -3; i <= 15; i++) {
      const sy = baseStartYear + i;
      list.push(`${sy}-${sy + 1}`);
    }
    return list;
  }

  loadDropdownData(): void {
    this.financialYears = this.generateFinancialYears();
    this.loadingService.show();
    this.apiService.get('target/dropdown-data').subscribe({
      next: (res: any) => {
        this.loadingService.hide();
        if (res?.status === 'success' && res.data) {
          const apiFYs = res.data.financial_years || [];
          const merged = new Set([...this.financialYears, ...apiFYs]);
          this.financialYears = Array.from(merged).sort((a, b) => {
            const yA = parseInt(a.split('-')[0]) || 0;
            const yB = parseInt(b.split('-')[0]) || 0;
            return yA - yB;
          });
          this.financialYearRecords = res.data.financial_year_records || [];
          this.employeeList = res.data.employees || [];

          // Initialize mode
          if (this.itemId) {
            this.setupEditMode(this.itemId);
          } else {
            this.setupAddMode(res.data.current_financial_year);
          }
        }
      },
      error: (err: any) => {
        this.loadingService.hide();
        console.error('Error fetching dropdown data:', err);
        this.toastr.error('Failed to load employee list', 'Error');
      }
    });
  }

  setupAddMode(defaultFY?: string): void {
    this.editMode = false;
    this.btnName = 'Save Target';
    this.title = 'Set Employee Target';

    const today = new Date();
    const currentMonth = today.getMonth() + 1;
    const currentYear = today.getFullYear();
    const sYear = currentMonth >= 4 ? currentYear : currentYear - 1;

    this.model.start_date = `${sYear}-04-01`;
    this.model.end_date = `${sYear + 1}-03-31`;
    this.model.financial_year = defaultFY || `${sYear}-${sYear + 1}`;
    this.selectedQuickFY = this.model.financial_year;
    this.model.is_active = 1;
    this.calculateTotals();
  }

  setupEditMode(id: any): void {
    this.editMode = true;
    this.btnName = 'Update Target';
    this.title = 'Edit Employee Target';

    if (this.targetItem && this.targetItem.id == id) {
      this.populateModel(this.targetItem);
    } else {
      this.loadingService.show();
      this.apiService.get(`target/${id}`).subscribe({
        next: (res: any) => {
          this.loadingService.hide();
          if (res?.data) {
            this.populateModel(res.data);
          }
        },
        error: (err: any) => {
          this.loadingService.hide();
          this.toastr.error('Failed to load target details', 'Error');
        }
      });
    }
  }

  populateModel(data: any): void {
    let sDate = data.start_date ? data.start_date.substring(0, 10) : '';
    let eDate = data.end_date ? data.end_date.substring(0, 10) : '';

    if (!sDate && data.financial_year) {
      const parts = data.financial_year.split('-');
      if (parts.length === 2) {
        const sy = parseInt(parts[0]);
        const ey = parseInt(parts[1]);
        if (!isNaN(sy) && !isNaN(ey)) {
          sDate = `${sy}-04-01`;
          eDate = `${ey}-03-31`;
        }
      }
    }

    this.model = {
      id: data.id,
      financial_year: data.financial_year,
      start_date: sDate,
      end_date: eDate,
      employee_id: data.employee_id,
      monthly_target: data.monthly_target || 0,
      apr_target: data.apr_target || 0,
      may_target: data.may_target || 0,
      jun_target: data.jun_target || 0,
      jul_target: data.jul_target || 0,
      aug_target: data.aug_target || 0,
      sep_target: data.sep_target || 0,
      oct_target: data.oct_target || 0,
      nov_target: data.nov_target || 0,
      dec_target: data.dec_target || 0,
      jan_target: data.jan_target || 0,
      feb_target: data.feb_target || 0,
      mar_target: data.mar_target || 0,
      annual_target: data.annual_target || 0,
      remarks: data.remarks || '',
      is_active: data.is_active !== undefined ? data.is_active : 1
    };

    this.selectedQuickFY = data.financial_year;
    this.defaultMonthlyTarget = this.model.monthly_target || 0;
    this.onEmployeeSelect();
    if (!this.selectedEmployeeObj && data) {
      this.selectedEmployeeObj = {
        name: data.employee_name,
        emp_no: data.emp_no,
        branch_name: data.branch_name,
        department_name: data.department_name,
        position_name: data.position_name,
        office_mobile_no: data.office_mobile_no || data.mobile_no
      };
    }
    this.calculateTotals();
    this.cdr.detectChanges();
  }

  onDateRangeChange(): void {
    if (this.model.start_date) {
      const parts = this.model.start_date.split('-');
      if (parts.length === 3) {
        const sYear = parseInt(parts[0]);
        if (!isNaN(sYear)) {
          if (!this.model.end_date || new Date(this.model.start_date) > new Date(this.model.end_date)) {
            this.model.end_date = `${sYear + 1}-03-31`;
          }
        }
      }
    }

    if (this.model.start_date && this.model.end_date) {
      // Check if matches an existing FY record
      const matched = this.financialYearRecords.find(
        r => r.start_date === this.model.start_date && r.end_date === this.model.end_date
      );
      if (matched) {
        this.model.financial_year = matched.name;
        this.selectedQuickFY = matched.name;
      } else {
        const sy = this.model.start_date.split('-')[0];
        const ey = this.model.end_date.split('-')[0];
        this.model.financial_year = sy === ey ? sy : `${sy}-${ey}`;
        this.selectedQuickFY = '';
      }
    }
  }

  onFYNameInputChange(): void {
    const val = (this.model.financial_year || '').trim();
    if (!val) return;

    // Check if matches an existing financial year record from database
    const matched = this.financialYearRecords.find(r => r.name.toLowerCase() === val.toLowerCase());
    if (matched) {
      if (matched.start_date) this.model.start_date = matched.start_date.substring(0, 10);
      if (matched.end_date) this.model.end_date = matched.end_date.substring(0, 10);
      this.selectedQuickFY = matched.name;
      return;
    }

    // Match YYYY-YYYY (e.g. 2027-2028)
    const matchFull = val.match(/(\d{4})\s*[-/]\s*(\d{4})/);
    if (matchFull) {
      const sy = parseInt(matchFull[1]);
      const ey = parseInt(matchFull[2]);
      if (!isNaN(sy) && !isNaN(ey)) {
        this.model.start_date = `${sy}-04-01`;
        this.model.end_date = `${ey}-03-31`;
        return;
      }
    }

    // Match YYYY-YY (e.g. 2027-28)
    const matchShort = val.match(/(\d{4})\s*[-/]\s*(\d{2})$/);
    if (matchShort) {
      const sy = parseInt(matchShort[1]);
      const century = Math.floor(sy / 100) * 100;
      const ey = century + parseInt(matchShort[2]);
      if (!isNaN(sy) && !isNaN(ey)) {
        this.model.start_date = `${sy}-04-01`;
        this.model.end_date = `${ey}-03-31`;
        return;
      }
    }

    // Match single 4-digit year (e.g. 2027)
    const matchSingle = val.match(/^(\d{4})$/);
    if (matchSingle) {
      const sy = parseInt(matchSingle[1]);
      if (!isNaN(sy) && sy >= 1900 && sy <= 2100) {
        this.model.start_date = `${sy}-04-01`;
        this.model.end_date = `${sy + 1}-03-31`;
        return;
      }
    }
  }

  onQuickFYSelect(val: string): void {
    if (!val) return;
    this.selectedQuickFY = val;
    const foundRecord = this.financialYearRecords.find(r => r.name === val);
    if (foundRecord) {
      this.model.financial_year = foundRecord.name;
      this.model.start_date = foundRecord.start_date;
      this.model.end_date = foundRecord.end_date;
    } else {
      this.model.financial_year = val;
      const parts = val.split('-');
      if (parts.length === 2) {
        const sy = parseInt(parts[0]);
        const ey = parseInt(parts[1]);
        if (!isNaN(sy) && !isNaN(ey)) {
          this.model.start_date = `${sy}-04-01`;
          this.model.end_date = `${ey}-03-31`;
        }
      }
    }
  }

  openNewFinancialYearModal(): void {
    const modalRef = this.modalService.open(NewFinancialYearModalComponent, {
      size: 'lg',
      backdrop: 'static',
      centered: true
    });

    modalRef.componentInstance.initialStartDate = this.model.start_date;
    modalRef.componentInstance.initialEndDate = this.model.end_date;

    modalRef.result.then((savedFY: any) => {
      if (savedFY && savedFY.name) {
        this.model.financial_year = savedFY.name;
        this.model.start_date = savedFY.start_date;
        this.model.end_date = savedFY.end_date;
        this.selectedQuickFY = savedFY.name;

        // Add to local lists if not present
        if (!this.financialYears.includes(savedFY.name)) {
          this.financialYears.push(savedFY.name);
          this.financialYears.sort((a, b) => {
            const yA = parseInt(a.split('-')[0]) || 0;
            const yB = parseInt(b.split('-')[0]) || 0;
            return yA - yB;
          });
        }

        const existingRecordIndex = this.financialYearRecords.findIndex(r => r.name === savedFY.name);
        if (existingRecordIndex >= 0) {
          this.financialYearRecords[existingRecordIndex] = savedFY;
        } else {
          this.financialYearRecords.push(savedFY);
        }

        this.cdr.detectChanges();
        this.toastr.success(`Selected Financial Year: ${savedFY.name}`, 'Financial Year Applied');
      }
    }).catch(() => {
      // Dismissed modal, do nothing
    });
  }

  onEmployeeSelect(): void {
    if (this.model.employee_id) {
      const found = this.employeeList.find(e => e.id == this.model.employee_id);
      if (found) {
        this.selectedEmployeeObj = found;
      }
    } else {
      this.selectedEmployeeObj = null;
    }
  }

  /**
   * Quick Action: Apply default monthly target to all 12 months
   */
  applyToAllMonths(): void {
    const val = parseFloat(this.defaultMonthlyTarget as any) || 0;
    if (val < 0) {
      this.toastr.warning('Please enter a valid positive target amount', 'Validation');
      return;
    }

    this.model.monthly_target = val;
    this.model.apr_target = val;
    this.model.may_target = val;
    this.model.jun_target = val;
    this.model.jul_target = val;
    this.model.aug_target = val;
    this.model.sep_target = val;
    this.model.oct_target = val;
    this.model.nov_target = val;
    this.model.dec_target = val;
    this.model.jan_target = val;
    this.model.feb_target = val;
    this.model.mar_target = val;

    this.calculateTotals();
    this.toastr.info(`Applied ${val.toLocaleString()} across all 12 financial year months. You can still modify individual months below.`, 'Copied to All Months');
  }

  /**
   * Recalculate Quarters and Annual Total
   */
  calculateTotals(): void {
    const apr = parseFloat(this.model.apr_target) || 0;
    const may = parseFloat(this.model.may_target) || 0;
    const jun = parseFloat(this.model.jun_target) || 0;
    const jul = parseFloat(this.model.jul_target) || 0;
    const aug = parseFloat(this.model.aug_target) || 0;
    const sep = parseFloat(this.model.sep_target) || 0;
    const oct = parseFloat(this.model.oct_target) || 0;
    const nov = parseFloat(this.model.nov_target) || 0;
    const dec = parseFloat(this.model.dec_target) || 0;
    const jan = parseFloat(this.model.jan_target) || 0;
    const feb = parseFloat(this.model.feb_target) || 0;
    const mar = parseFloat(this.model.mar_target) || 0;

    this.q1Total = apr + may + jun;
    this.q2Total = jul + aug + sep;
    this.q3Total = oct + nov + dec;
    this.q4Total = jan + feb + mar;

    this.model.annual_target = this.q1Total + this.q2Total + this.q3Total + this.q4Total;
    this.averageMonthly = this.model.annual_target > 0 ? (this.model.annual_target / 12) : 0;
  }

  onStatusChange(event: any): void {
    this.model.is_active = event?.target?.checked ? 1 : 0;
  }

  saveTarget(): void {
    if (!this.model.start_date || !this.model.end_date) {
      this.toastr.error('Please select both Start Date and End Date range', 'Validation Error');
      return;
    }

    if (new Date(this.model.start_date) > new Date(this.model.end_date)) {
      this.toastr.error('End Date cannot be earlier than Start Date', 'Validation Error');
      return;
    }

    if (!this.model.financial_year) {
      this.onDateRangeChange();
    }

    if (!this.model.employee_id) {
      this.toastr.error('Please select an Employee', 'Validation Error');
      return;
    }

    if (this.model.annual_target <= 0) {
      this.toastr.warning('Please set a target value for at least one month', 'Validation Warning');
      return;
    }

    this.loading = true;
    this.loadingService.show();

    if (this.editMode && this.model.id) {
      this.apiService.post(`target/update/${this.model.id}`, this.model).subscribe({
        next: (res: any) => {
          this.loading = false;
          this.loadingService.hide();
          this.toastr.success('Target updated successfully', 'Success');
          this.targetSaved.emit(res);
          this.closeModal('success');
        },
        error: (err: any) => {
          this.loading = false;
          this.loadingService.hide();
          const msg = err?.error?.message || err?.message || 'Failed to update target';
          this.toastr.error(msg, 'Error');
        }
      });
    } else {
      this.apiService.post('target/add', this.model).subscribe({
        next: (res: any) => {
          this.loading = false;
          this.loadingService.hide();
          this.toastr.success('Target created successfully', 'Success');
          this.targetSaved.emit(res);
          this.closeModal('success');
        },
        error: (err: any) => {
          this.loading = false;
          this.loadingService.hide();
          const msg = err?.error?.message || err?.message || 'Failed to create target';
          this.toastr.error(msg, 'Error');
        }
      });
    }
  }

  closeModal(reason: string = 'close'): void {
    try {
      this.activeModal.close(reason);
    } catch {
      // If used as route / tab
      this.router.navigate(['/masters/target']);
    }
  }

  dismissModal(): void {
    try {
      this.activeModal.dismiss();
    } catch {
      this.router.navigate(['/masters/target']);
    }
  }

  getCurrentFinancialYear(): string {
    const today = new Date();
    const month = today.getMonth() + 1;
    const year = today.getFullYear();
    return month >= 4 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
  }
}
