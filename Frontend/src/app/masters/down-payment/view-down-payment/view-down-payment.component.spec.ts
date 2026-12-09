import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewDownPaymentComponent } from './view-down-payment.component';

describe('ViewDownPaymentComponent', () => {
  let component: ViewDownPaymentComponent;
  let fixture: ComponentFixture<ViewDownPaymentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewDownPaymentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewDownPaymentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
