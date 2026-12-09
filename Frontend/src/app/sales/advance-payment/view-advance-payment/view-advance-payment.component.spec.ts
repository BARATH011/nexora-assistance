import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewAdvancePaymentComponent } from './view-advance-payment.component';

describe('ViewAdvancePaymentComponent', () => {
  let component: ViewAdvancePaymentComponent;
  let fixture: ComponentFixture<ViewAdvancePaymentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewAdvancePaymentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewAdvancePaymentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
