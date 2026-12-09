import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewJobWorkInvoiceComponent } from './view-job-work-invoice.component';

describe('ViewJobWorkInvoiceComponent', () => {
  let component: ViewJobWorkInvoiceComponent;
  let fixture: ComponentFixture<ViewJobWorkInvoiceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewJobWorkInvoiceComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewJobWorkInvoiceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
