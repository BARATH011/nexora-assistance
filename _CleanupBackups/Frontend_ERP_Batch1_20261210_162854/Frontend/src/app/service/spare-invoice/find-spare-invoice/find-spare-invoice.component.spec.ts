import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindSpareInvoiceComponent } from './find-spare-invoice.component';

describe('FindSpareInvoiceComponent', () => {
  let component: FindSpareInvoiceComponent;
  let fixture: ComponentFixture<FindSpareInvoiceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindSpareInvoiceComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindSpareInvoiceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
