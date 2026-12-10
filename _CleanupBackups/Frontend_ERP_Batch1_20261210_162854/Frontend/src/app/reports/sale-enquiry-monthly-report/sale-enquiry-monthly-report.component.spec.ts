import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SaleEnquiryMonthlyReportComponent } from './sale-enquiry-monthly-report.component';

describe('SaleEnquiryMonthlyReportComponent', () => {
  let component: SaleEnquiryMonthlyReportComponent;
  let fixture: ComponentFixture<SaleEnquiryMonthlyReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SaleEnquiryMonthlyReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SaleEnquiryMonthlyReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
