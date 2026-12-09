import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmployeeWiseConsolidateReportComponent } from './employee-wise-consolidate-report.component';

describe('EmployeeWiseConsolidateReportComponent', () => {
  let component: EmployeeWiseConsolidateReportComponent;
  let fixture: ComponentFixture<EmployeeWiseConsolidateReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeWiseConsolidateReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EmployeeWiseConsolidateReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
