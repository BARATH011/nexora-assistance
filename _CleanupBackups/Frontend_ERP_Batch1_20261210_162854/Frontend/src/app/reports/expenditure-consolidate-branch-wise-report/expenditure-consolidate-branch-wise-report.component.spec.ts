import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExpenditureConsolidateBranchWiseReportComponent } from './expenditure-consolidate-branch-wise-report.component';

describe('ExpenditureConsolidateBranchWiseReportComponent', () => {
  let component: ExpenditureConsolidateBranchWiseReportComponent;
  let fixture: ComponentFixture<ExpenditureConsolidateBranchWiseReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExpenditureConsolidateBranchWiseReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ExpenditureConsolidateBranchWiseReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
