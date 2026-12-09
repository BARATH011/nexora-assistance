import { CommonModule } from '@angular/common';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { DynamicDatatableComponent } from './dynamic-datatable.component';
import { DateFormatPipe } from 'src/app/_pipe/date-format.pipe';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';

describe('DynamicDatatableComponent', () => {
  let component: DynamicDatatableComponent;
  let fixture: ComponentFixture<DynamicDatatableComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DynamicDatatableComponent, DateFormatPipe, NumberFormatPipe],
      imports: [CommonModule, FormsModule],
      providers: [
        { provide: MasterdataService, useValue: {} },
        { provide: ModalService, useValue: {} },
        { provide: Router, useValue: {} },
        { provide: ActivatedRoute, useValue: {} },
      ],
      schemas: [NO_ERRORS_SCHEMA], // <app-common-filter> / <app-context-menu> are stubbed
    }).compileComponents();

    fixture = TestBed.createComponent(DynamicDatatableComponent);
    component = fixture.componentInstance;
    component.headers = [
      { key: 'name', display: 'Name' },
      { key: 'status', display: 'Status' },
    ];
    component.tableData = {
      records: [{ id: 1, name: 'Alpha', status: 'Open', selected: false }],
      totalRecords: 1,
      totalPages: 1,
      currentPage: 1,
    };
    component.ngOnChanges();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders one data row and derives visible headers from the input', () => {
    expect(component.visibleHeaders.map((h) => h.key)).toEqual(['name', 'status']);
    expect(fixture.nativeElement.querySelectorAll('tbody tr.dt-row').length).toBe(1);
  });

  it('hides a column locally without mutating the headers input', () => {
    component.toggleColumn('status');
    expect(component.visibleHeaders.map((h) => h.key)).toEqual(['name']);
    expect(component.headers.length).toBe(2);
  });

  it('search filters from the pristine copy and is reversible', () => {
    component.searchTerm = 'zzz';
    component.applyFilter();
    expect(component.filteredData.length).toBe(0);

    component.searchTerm = '';
    component.applyFilter();
    expect(component.filteredData.length).toBe(1);
  });

  it('pagination fires filterChanged with the unchanged payload shape', () => {
    const spy = spyOn(component.filterChanged, 'emit');
    component.totalPages = 3;
    component.currentPage = 1;
    component.nextPage();
    expect(spy).toHaveBeenCalledWith(
      jasmine.objectContaining({ currentPage: 2, perPage: component.itemsPerPage }),
    );
  });

  it('maps workflow statuses to a colour semantic', () => {
    expect(component.cellHighlightClass('Open')).toBe('sc-status-danger');
    expect(component.cellHighlightClass('Approved')).toBe('sc-status-success');
    expect(component.cellHighlightClass('Unknown')).toBe('');
  });

  it('determines quick search visibility based on enablefilter and showQuickSearch', () => {
    // When enablefilter is false, quick search is visible by default
    component.enablefilter = false;
    expect(component.isQuickSearchVisible).toBe(true);

    // When enablefilter is true, duplicate toolbar quick search is hidden by default
    component.enablefilter = true;
    expect(component.isQuickSearchVisible).toBe(false);

    // Explicit override overrides default behavior
    component.showQuickSearch = true;
    expect(component.isQuickSearchVisible).toBe(true);

    component.showQuickSearch = false;
    expect(component.isQuickSearchVisible).toBe(false);
  });
});