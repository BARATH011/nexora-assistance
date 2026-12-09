import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PaymentMeansComponent } from './payment-means.component';

describe('PaymentMeansComponent', () => {
  let component: PaymentMeansComponent;
  let fixture: ComponentFixture<PaymentMeansComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaymentMeansComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(PaymentMeansComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
