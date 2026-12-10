import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SalesCreditMemoReportReportComponent } from './sales-credit-memo-report-report.component';

describe('SalesCreditMemoReportReportComponent', () => {
  let component: SalesCreditMemoReportReportComponent;
  let fixture: ComponentFixture<SalesCreditMemoReportReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SalesCreditMemoReportReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SalesCreditMemoReportReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
