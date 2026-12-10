import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindAdvancePaymentComponent } from './find-advance-payment.component';

describe('FindAdvancePaymentComponent', () => {
  let component: FindAdvancePaymentComponent;
  let fixture: ComponentFixture<FindAdvancePaymentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindAdvancePaymentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindAdvancePaymentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
