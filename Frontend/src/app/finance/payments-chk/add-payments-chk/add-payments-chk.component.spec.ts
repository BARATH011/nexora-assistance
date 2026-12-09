import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddPaymentsChkComponent } from './add-payments-chk.component';

describe('AddPaymentsChkComponent', () => {
  let component: AddPaymentsChkComponent;
  let fixture: ComponentFixture<AddPaymentsChkComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddPaymentsChkComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddPaymentsChkComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
