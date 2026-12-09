import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PurchaseConsolidateReportComponent } from './purchase-consolidate-report.component';

describe('PurchaseConsolidateReportComponent', () => {
  let component: PurchaseConsolidateReportComponent;
  let fixture: ComponentFixture<PurchaseConsolidateReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PurchaseConsolidateReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PurchaseConsolidateReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
