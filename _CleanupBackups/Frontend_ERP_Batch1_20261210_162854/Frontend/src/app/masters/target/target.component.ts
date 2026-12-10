import { ChangeDetectorRef, Component, Input, NgZone, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddTargetComponent } from './add-target/add-target.component';
import { CarryForwardTargetComponent } from './carry-forward-target/carry-forward-target.component';
import { NewFinancialYearModalComponent } from './new-financial-year-modal/new-financial-year-modal.component';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-target',
  templateUrl: './target.component.html',
  styleUrls: ['./target.component.scss']
})
export class TargetComponent implements OnInit, OnDestroy {
  rowBtnConfig: any[] = [];
  tableHeaders: any[] = [
    { key: 'financial_year', display: 'Financial Year' },
    { key: 'employee_name', display: 'Employee Name' },
    { key: 'emp_no', display: 'Employee ID' },
    { key: 'branch_name', display: 'Branch' },
    { key: 'department_name', display: 'Department' },
    { key: 'position_name', display: 'Position' },
    { key: 'office_mobile_no', display: 'Office Mobile No' },
    { key: 'monthly_target', display: 'Base Month Target', format: 'indianCurrency', sumTotal: true },
    { key: 'annual_target', display: 'Annual Target', format: 'indianCurrency', sumTotal: true },
    { key: 'is_active', display: 'Status', condition: (item: any) => item.is_active === 1 ? 'Active' : 'Inactive' },
  ];

  options: any = { 
    excel: true, 
    title: 'Target Master', 
    search: true, 
    page_length: true, 
    is_grandTotal: true,
    actionColumnWidth: '310px'
  };
  loading = false;
  dataList: any[] = [];
  filteredDataList: any[] = [];
  modalRef: any;

  public userPermissions: any = {};
  public buttonConfig: any = {};

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title: string = 'Target Master';
  @Input('menuId') menuId!: number;

  financialYears: string[] = [];
  selectedFinancialYear: string = 'All';
  selectedEmployeeId: string = 'All';
  employeeList: any[] = [];

  // Summary Metrics
  totalTargetsCount: number = 0;
  totalAnnualTargetAmount: number = 0;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private ngbModal: NgbModal,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService,
    private tabService: TabService
  ) {}

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId) || {
      is_list: 1,
      is_addnew: 1,
      is_edit: 1,
      is_view: 1,
      title: 'Target Master'
    };

    if (this.userPermissions.title) {
      this.title = this.userPermissions.title;
    }

    this.configureButtons();
    this.loadDropdownData();
    this.getAllTargets();
  }

  configureButtons(): void {
    if (this.userPermissions?.is_addnew !== 0) {
      this.buttonConfig = {
        name: '+ Add New Target',
        class: 'btn-primary shadow-sm',
        onclickevent: () => this.addNew(),
      };
    }

    this.rowBtnConfig = [];
    if (this.userPermissions?.is_edit !== 0) {
      this.rowBtnConfig.push({
        name: 'Edit',
        icon: 'feather icon-edit-2',
        class: 'btn-outline-primary',
        title: 'Edit Target',
        onclick: (item: any) => this.editItem(item),
      });
    }

    this.rowBtnConfig.push({
      name: 'Copy to Next FY',
      icon: 'feather icon-repeat',
      class: 'btn-outline-info',
      title: 'Carry Forward Target to Next Financial Year',
      onclick: (item: any) => this.quickCarryForwardSingle(item),
    });

    this.rowBtnConfig.push({
      name: 'Delete',
      icon: 'feather icon-trash-2',
      class: 'btn-outline-danger',
      title: 'Delete Target',
      onclick: (item: any) => this.deleteItem(item),
    });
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

    this.apiService.get('target/dropdown-data').subscribe({
      next: (res: any) => {
        if (res?.status === 'success' && res.data) {
          if (res.data.financial_years && res.data.financial_years.length > 0) {
            const set = new Set([...this.financialYears, ...res.data.financial_years]);
            this.financialYears = Array.from(set).sort((a, b) => {
              const yA = parseInt(a.split('-')[0]) || 0;
              const yB = parseInt(b.split('-')[0]) || 0;
              return yA - yB;
            });
          }
          this.employeeList = res.data.employees || [];
        }
      },
      error: (err: any) => {
        console.error('Error loading dropdown data:', err);
      }
    });
  }

  getAllTargets(): void {
    this.loading = true;
    this.loadingService.show();

    let queryParams = '';
    const params: string[] = [];
    if (this.selectedFinancialYear && this.selectedFinancialYear !== 'All') {
      params.push(`financial_year=${encodeURIComponent(this.selectedFinancialYear)}`);
    }
    if (this.selectedEmployeeId && this.selectedEmployeeId !== 'All') {
      params.push(`employee_id=${encodeURIComponent(this.selectedEmployeeId)}`);
    }
    if (params.length > 0) {
      queryParams = '?' + params.join('&');
    }

    this.apiService.get(`target${queryParams}`).subscribe({
      next: (res: any) => {
        const rawList = res?.data || [];
        this.dataList = rawList.map((item: any) => ({
          ...item,
          emp_no: item.emp_no || '-',
          branch_name: item.branch_name || '-',
          department_name: item.department_name || '-',
          position_name: item.position_name || '-',
          office_mobile_no: item.office_mobile_no || item.mobile_no || '-'
        }));
        this.computeSummary();
        this.loading = false;
        this.loadingService.hide();
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        this.loading = false;
        this.loadingService.hide();
        console.error('Error fetching targets:', err);
        this.toastr.error('Failed to load targets', 'Error');
      }
    });
  }

  onFilterChange(): void {
    this.getAllTargets();
  }

  resetFilters(): void {
    this.selectedFinancialYear = 'All';
    this.selectedEmployeeId = 'All';
    this.getAllTargets();
  }

  computeSummary(): void {
    this.totalTargetsCount = this.dataList.length;
    this.totalAnnualTargetAmount = this.dataList.reduce((acc, curr) => acc + (parseFloat(curr.annual_target) || 0), 0);
  }

  addNew(): void {
    this.modalRef = this.modalService.showStaticModal('xl', 'Set Employee Target', AddTargetComponent);
    if (this.modalRef && this.modalRef.componentInstance) {
      this.modalRef.componentInstance.title = 'Set Employee Target';
      this.modalRef.componentInstance.itemId = null;
    }

    this.modalRef.result.then(
      (result: any) => {
        if (result === 'success') {
          this.getAllTargets();
        }
      },
      () => {}
    );
  }

  editItem(item: any): void {
    this.modalRef = this.modalService.showStaticModal('xl', 'Edit Employee Target', AddTargetComponent);
    if (this.modalRef && this.modalRef.componentInstance) {
      this.modalRef.componentInstance.title = 'Edit Employee Target';
      this.modalRef.componentInstance.itemId = item.id;
      this.modalRef.componentInstance.targetItem = item;
    }

    this.modalRef.result.then(
      (result: any) => {
        if (result === 'success') {
          this.getAllTargets();
        }
      },
      () => {}
    );
  }

  deleteItem(item: any): void {
    Swal.fire({
      title: 'Delete Target?',
      text: `Are you sure you want to remove the target for ${item.employee_name || 'this employee'} (${item.financial_year})?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e02424',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Yes, delete',
      cancelButtonText: 'Cancel',
      reverseButtons: true,
      focusCancel: true
    }).then((result) => {
      if (result.isConfirmed) {
        this.loadingService.show();
        this.apiService.post(`target/delete/${item.id}`, {}).subscribe({
          next: () => {
            this.loadingService.hide();
            Swal.fire({
              title: 'Deleted!',
              text: 'Target record deleted successfully.',
              icon: 'success',
              timer: 2000,
              showConfirmButton: false
            });
            this.getAllTargets();
          },
          error: (err: any) => {
            this.loadingService.hide();
            Swal.fire({
              title: 'Error!',
              text: err?.error?.message || err?.message || 'Failed to delete target',
              icon: 'error'
            });
          }
        });
      }
    });
  }

  openCarryForwardModal(): void {
    this.modalRef = this.modalService.showStaticModal('xl', 'Carry Forward Employee Targets', CarryForwardTargetComponent);
    if (this.modalRef && this.modalRef.componentInstance) {
      this.modalRef.componentInstance.initialSourceFY = this.selectedFinancialYear !== 'All' ? this.selectedFinancialYear : '';
    }

    this.modalRef.result.then(
      (result: any) => {
        if (result?.status === 'success' || result === 'success') {
          if (result?.target_financial_year) {
            this.selectedFinancialYear = result.target_financial_year;
          }
          this.loadDropdownData();
          this.getAllTargets();
        }
      },
      () => {}
    );
  }

  quickCarryForwardSingle(item: any): void {
    this.modalRef = this.modalService.showStaticModal('xl', `Carry Forward Target: ${item.employee_name}`, CarryForwardTargetComponent);
    if (this.modalRef && this.modalRef.componentInstance) {
      this.modalRef.componentInstance.initialSourceFY = item.financial_year;
    }

    this.modalRef.result.then(
      (result: any) => {
        if (result?.status === 'success' || result === 'success') {
          if (result?.target_financial_year) {
            this.selectedFinancialYear = result.target_financial_year;
          }
          this.loadDropdownData();
          this.getAllTargets();
        }
      },
      () => {}
    );
  }

  openNewFinancialYearModal(): void {
    const modalRef = this.ngbModal.open(NewFinancialYearModalComponent, {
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
        this.selectedFinancialYear = savedFY.name;
        this.loadDropdownData();
        this.getAllTargets();
      }
    }).catch(() => {});
  }

  ngOnDestroy(): void {}
}
