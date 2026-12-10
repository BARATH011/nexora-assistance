import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SalesInvoicePdfComponent } from './sales-invoice-pdf.component';

describe('SalesInvoicePdfComponent', () => {
  let component: SalesInvoicePdfComponent;
  let fixture: ComponentFixture<SalesInvoicePdfComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SalesInvoicePdfComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SalesInvoicePdfComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
