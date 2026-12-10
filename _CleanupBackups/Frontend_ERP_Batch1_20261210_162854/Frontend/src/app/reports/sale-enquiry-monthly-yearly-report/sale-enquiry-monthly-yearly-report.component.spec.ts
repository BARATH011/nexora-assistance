import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SaleEnquiryMonthlyYearlyReportComponent } from './sale-enquiry-monthly-yearly-report.component';

describe('SaleEnquiryMonthlyYearlyReportComponent', () => {
  let component: SaleEnquiryMonthlyYearlyReportComponent;
  let fixture: ComponentFixture<SaleEnquiryMonthlyYearlyReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SaleEnquiryMonthlyYearlyReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SaleEnquiryMonthlyYearlyReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
