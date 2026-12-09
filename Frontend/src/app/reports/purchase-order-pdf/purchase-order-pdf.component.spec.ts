import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PurchaseOrderPdfComponent } from './purchase-order-pdf.component';

describe('PurchaseOrderPdfComponent', () => {
  let component: PurchaseOrderPdfComponent;
  let fixture: ComponentFixture<PurchaseOrderPdfComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PurchaseOrderPdfComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PurchaseOrderPdfComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
