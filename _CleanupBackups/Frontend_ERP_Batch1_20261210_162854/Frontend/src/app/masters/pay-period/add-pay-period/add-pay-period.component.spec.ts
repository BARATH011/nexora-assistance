import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddPayPeriodComponent } from './add-pay-period.component';

describe('AddPayPeriodComponent', () => {
  let component: AddPayPeriodComponent;
  let fixture: ComponentFixture<AddPayPeriodComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddPayPeriodComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddPayPeriodComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
