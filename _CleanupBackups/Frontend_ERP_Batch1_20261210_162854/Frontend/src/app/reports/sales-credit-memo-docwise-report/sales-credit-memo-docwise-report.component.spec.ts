import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SalesCreditMemoDocwiseReportComponent } from './sales-credit-memo-docwise-report.component';

describe('SalesCreditMemoDocwiseReportComponent', () => {
  let component: SalesCreditMemoDocwiseReportComponent;
  let fixture: ComponentFixture<SalesCreditMemoDocwiseReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SalesCreditMemoDocwiseReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SalesCreditMemoDocwiseReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
