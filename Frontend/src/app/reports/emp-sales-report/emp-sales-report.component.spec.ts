import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmpSalesReportComponent } from './emp-sales-report.component';

describe('EmpSalesReportComponent', () => {
  let component: EmpSalesReportComponent;
  let fixture: ComponentFixture<EmpSalesReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmpSalesReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EmpSalesReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
