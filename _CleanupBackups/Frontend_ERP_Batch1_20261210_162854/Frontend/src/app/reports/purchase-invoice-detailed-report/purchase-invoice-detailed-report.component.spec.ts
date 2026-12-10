import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PurchaseInvoiceDetailedReportComponent } from './purchase-invoice-detailed-report.component';

describe('PurchaseInvoiceDetailedReportComponent', () => {
  let component: PurchaseInvoiceDetailedReportComponent;
  let fixture: ComponentFixture<PurchaseInvoiceDetailedReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PurchaseInvoiceDetailedReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PurchaseInvoiceDetailedReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
