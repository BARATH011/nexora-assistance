import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-report-filter',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './report-filter.component.html',
  styleUrl: './report-filter.component.scss'
})

export class ReportFilterComponent implements OnInit {
  statusList: any[] = [
    { label: "Annual Report", value: "Annual Report" },
    { label: "Quarterly Report", value: "Quarterly Report" },
    { label: "Monthly Report", value: "Monthly Report" },
    { label: "Periodic Report", value: "Periodic Report" }
  ];
   @Output() filterChanged = new EventEmitter<any>();

  selectedStatus: string = 'All';
  current_date = new Date();
  filterForm: FormGroup;
  based_list: any = [
    { value: 'daterangebased', label: 'Date Range' },
    { value: 'searchbased', label: 'Search' },
    { value: 'statusbased', label: 'Status' },

  ]
  search_based_on: any;
  disabled_flg: boolean;
  constructor(private fb: FormBuilder) {
    let startDate = this.getStartOfYear();

    let endDate = this.current_date.toISOString().slice(0, 10);
    this.filterForm = this.fb.group({
      // search_based_on: [''],
      // search: [''],
      startDate: [{ value: startDate, disabled: true }],
      endDate: [{ value: endDate, disabled: true }],
      bp_project: ['All'],
      cost_center: ['All'],
      report_type: ['Annual Report']
    });
  }

  ngOnInit(): void {

  }

  // getStartOfMonth(): string {
  //   let currentDate = new Date();
  //   let startOfMonthDate = new Date(currentDate.getFullYear(),currentDate.getMonth(), 1, currentDate.getHours()).toISOString();

  //   return startOfMonthDate.slice(0, 10);
  // }

  // getStartOfYear(): string {
  //   let currentDate = new Date();
  //   let startOfMonthDate = new Date(currentDate.getFullYear(),0, 1,6).toISOString();

  //   return startOfMonthDate.slice(0, 10);
  // }

  getStartOfYear(): string {
    const date = new Date(this.current_date.getFullYear(), 0, 1, 6);
    return date.toISOString().slice(0, 10); // Format YYYY-MM-DD
  }

  getStartOfMonth(): string {
    const date = new Date(this.current_date.getFullYear(), this.current_date.getMonth(), 1, 6);
    return date.toISOString().slice(0, 10);
  }

  getStartOfQuarter(): string {
    const currentDate = this.current_date;
    const month = currentDate.getMonth();
    // Calculate the starting month for the quarter (Quarter is in groups of 3 months)
    const quarterStartMonth = month - 3;
    const date = new Date(currentDate.getFullYear(), quarterStartMonth, 1, 6);
    return date.toISOString().slice(0, 10);
  }


  onStatusChange(event: any) {
    let startDate: any;
    let endDate: any;
    let report_type = event.target.value;
    if (report_type == "Annual Report") {
      startDate = this.getStartOfYear();

      this.disabled_flg = true;
    }
    else if (report_type === "Quarterly Report") {
      // Set the start date to 3 months ago from today
      startDate = this.getStartOfQuarter(); // Implement this helper function
      this.disabled_flg = true;
    }
    else if (report_type == "Monthly Report") {
      startDate = this.getStartOfMonth();

      this.disabled_flg = true;
    }
    else if (report_type == "Periodic Report") {
      startDate = this.getStartOfMonth();

      this.disabled_flg = false;
    }
    endDate = this.current_date.toISOString().slice(0, 10);
    this.filterForm = this.fb.group({
      // search_based_on: [''],
      // search: [''],
      startDate: [{ value: startDate, disabled: this.disabled_flg }],
      endDate: [{ value: endDate, disabled: this.disabled_flg }],
      bp_project: ['All'],
      cost_center: ['All'],
      report_type: [report_type]
    });
  }

  applyFilters(): void {
     this.filterChanged.emit(this.filterForm.getRawValue());
  }

  onBasedChange(event: any) {
    //this.filterChanged.emit({ status: this.selectedStatus });
  }
}
