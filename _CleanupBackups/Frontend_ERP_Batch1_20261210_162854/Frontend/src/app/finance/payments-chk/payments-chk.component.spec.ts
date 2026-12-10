import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PaymentsChkComponent } from './payments-chk.component';

describe('PaymentsChkComponent', () => {
  let component: PaymentsChkComponent;
  let fixture: ComponentFixture<PaymentsChkComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaymentsChkComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PaymentsChkComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
