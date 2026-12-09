import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindPayPeriodComponent } from './find-pay-period.component';

describe('FindPayPeriodComponent', () => {
  let component: FindPayPeriodComponent;
  let fixture: ComponentFixture<FindPayPeriodComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindPayPeriodComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindPayPeriodComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
