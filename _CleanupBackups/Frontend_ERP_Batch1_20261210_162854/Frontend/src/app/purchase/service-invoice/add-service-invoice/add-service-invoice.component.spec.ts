import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddServiceInvoiceComponent } from './add-service-invoice.component';

describe('AddServiceInvoiceComponent', () => {
  let component: AddServiceInvoiceComponent;
  let fixture: ComponentFixture<AddServiceInvoiceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddServiceInvoiceComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddServiceInvoiceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
