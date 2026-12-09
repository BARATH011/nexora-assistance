import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddSpareInvoiceComponent } from './add-spare-invoice.component';

describe('AddSpareInvoiceComponent', () => {
  let component: AddSpareInvoiceComponent;
  let fixture: ComponentFixture<AddSpareInvoiceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddSpareInvoiceComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddSpareInvoiceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
