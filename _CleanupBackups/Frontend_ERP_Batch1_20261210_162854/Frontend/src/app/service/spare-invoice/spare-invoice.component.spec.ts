import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SpareInvoiceComponent } from './spare-invoice.component';

describe('SpareInvoiceComponent', () => {
  let component: SpareInvoiceComponent;
  let fixture: ComponentFixture<SpareInvoiceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SpareInvoiceComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SpareInvoiceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
