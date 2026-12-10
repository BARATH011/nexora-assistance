import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PurchaseCreditmemoReportComponent } from './purchase-creditmemo-report.component';

describe('PurchaseCreditmemoReportComponent', () => {
  let component: PurchaseCreditmemoReportComponent;
  let fixture: ComponentFixture<PurchaseCreditmemoReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PurchaseCreditmemoReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PurchaseCreditmemoReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
