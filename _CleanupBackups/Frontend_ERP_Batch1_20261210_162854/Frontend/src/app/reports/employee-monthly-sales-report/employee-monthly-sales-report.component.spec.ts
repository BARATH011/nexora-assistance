import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmployeeMonthlySalesReportComponent } from './employee-monthly-sales-report.component';

describe('EmployeeMonthlySalesReportComponent', () => {
  let component: EmployeeMonthlySalesReportComponent;
  let fixture: ComponentFixture<EmployeeMonthlySalesReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeMonthlySalesReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EmployeeMonthlySalesReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
