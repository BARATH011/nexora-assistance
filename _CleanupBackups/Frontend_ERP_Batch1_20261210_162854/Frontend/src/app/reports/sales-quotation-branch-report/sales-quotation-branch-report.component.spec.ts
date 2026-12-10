import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SalesQuotationBranchReportComponent } from './sales-quotation-branch-report.component';

describe('SalesQuotationBranchReportComponent', () => {
  let component: SalesQuotationBranchReportComponent;
  let fixture: ComponentFixture<SalesQuotationBranchReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SalesQuotationBranchReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SalesQuotationBranchReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
