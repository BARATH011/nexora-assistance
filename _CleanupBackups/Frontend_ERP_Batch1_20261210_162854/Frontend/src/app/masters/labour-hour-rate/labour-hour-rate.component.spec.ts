import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LabourHourRateComponent } from './labour-hour-rate.component';

describe('LabourHourRateComponent', () => {
  let component: LabourHourRateComponent;
  let fixture: ComponentFixture<LabourHourRateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LabourHourRateComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LabourHourRateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
