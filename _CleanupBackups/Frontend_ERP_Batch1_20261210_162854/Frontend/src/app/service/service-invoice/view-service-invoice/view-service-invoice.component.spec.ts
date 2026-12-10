import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewServiceInvoiceComponent } from './view-service-invoice.component';

describe('ViewServiceInvoiceComponent', () => {
  let component: ViewServiceInvoiceComponent;
  let fixture: ComponentFixture<ViewServiceInvoiceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewServiceInvoiceComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewServiceInvoiceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
