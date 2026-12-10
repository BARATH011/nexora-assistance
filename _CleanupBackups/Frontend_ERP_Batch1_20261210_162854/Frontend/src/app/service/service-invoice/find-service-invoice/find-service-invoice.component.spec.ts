import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindServiceInvoiceComponent } from './find-service-invoice.component';

describe('FindServiceInvoiceComponent', () => {
  let component: FindServiceInvoiceComponent;
  let fixture: ComponentFixture<FindServiceInvoiceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindServiceInvoiceComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindServiceInvoiceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
