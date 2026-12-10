import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewSpareInvoiceComponent } from './view-spare-invoice.component';

describe('ViewSpareInvoiceComponent', () => {
  let component: ViewSpareInvoiceComponent;
  let fixture: ComponentFixture<ViewSpareInvoiceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewSpareInvoiceComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewSpareInvoiceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
