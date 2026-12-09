import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
// import { SharedModule } from '../theme/shared/shared.module';

@Component({
  selector: 'app-common-filter',

  templateUrl: './common-filter.component.html',
  styleUrls: ['./common-filter.component.scss']
})
export class CommonFilterComponent implements OnInit, OnChanges {
  @Input() statusList: any[] = [
    {label:'Open', value:'Open'},
    {label:'Closed', value:'Closed'},
    {label:'Cancelled', value:'Cancelled'},
    {label:'Pending', value:'Pending'},
  ];
      typeList: any[] = [
    {label:'PDC', value:'PDC'},
    {label:'CDC', value:'CDC'},
  ];
  @Input() filterData: any;
  @Output() filterChanged = new EventEmitter<any>();

  selectedStatus: string = 'All';
  selectedType: string = 'All';
  current_date = new Date();
  filterForm: FormGroup;
   @Input() showTypeField: boolean = false;
  @Input() showSourceFilter: boolean = false;
  @Input() sourceList: any[] = [];
  based_list:any = [
    {value:'daterangebased', label:'Date Range'},
    {value:'searchbased', label:'Search'},
    {value:'statusbased', label:'Status'},

  ]
  search_based_on:any;
  constructor(private fb: FormBuilder) {
    this.filterForm = this.fb.group({
      search_based_on: [''],
      search: [''],
      startDate: [''],
      endDate: [''],
      status: ['All'],
      type: ['All'],
      source: ['']
    });
  }

  ngOnInit(): void {
    const startDate = this.filterData?.startDate || this.getPrevMonth(this.current_date);
    const endDate = this.filterData?.endDate || this.current_date.toISOString().slice(0, 10);
    this.filterForm.patchValue({
      startDate,
      endDate,
      search: this.filterData?.search || '',
      status: this.filterData?.status || 'All',
      type: this.filterData?.type || 'All',
      source: this.filterData?.source || ''
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['filterData'] && !changes['filterData'].firstChange && this.filterData) {
      this.filterForm.patchValue({
        startDate: this.filterData.startDate || this.filterForm.get('startDate')?.value,
        endDate: this.filterData.endDate || this.filterForm.get('endDate')?.value,
        search: this.filterData.search !== undefined ? this.filterData.search : this.filterForm.get('search')?.value,
        status: this.filterData.status || this.filterForm.get('status')?.value,
        type: this.filterData.type || this.filterForm.get('type')?.value,
        source: this.filterData.source || this.filterForm.get('source')?.value
      }, { emitEvent: false });
    }
  }

  getStartOfMonth(): string {
    let currentDate = new Date();
    let startOfMonthDate = new Date(currentDate.getFullYear(),currentDate.getMonth(), 1, currentDate.getHours()).toISOString();

    return startOfMonthDate.slice(0, 10);
  }

  getPrevMonth(date: Date): string {
    const d = new Date(date);
    d.setMonth(d.getMonth()-1);

    // // Handle year increment if month addition crosses year boundary
    // if (d.getMonth() !== (date.getMonth()) % 12) {
    //   d.setDate(0);
    // }

    return d.toISOString().slice(0, 10);
  }

  onStatusChange(event: any) {
    // this.filterChanged.emit({ status: this.selectedStatus });
    this.applyFilters();
  }
  onTypeChange(event: any) {
    // this.filterChanged.emit({ type: this.selectedType });
    this.applyFilters();
  }

  applyFilters(): void {
    this.filterChanged.emit(this.filterForm.value);
  }

  onBasedChange(event: any) {
    //this.filterChanged.emit({ status: this.selectedStatus });
  }
}
