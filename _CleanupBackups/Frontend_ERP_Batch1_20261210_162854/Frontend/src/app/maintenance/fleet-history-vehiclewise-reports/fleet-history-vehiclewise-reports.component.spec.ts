import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FleetHistoryVehiclewiseReportsComponent } from './fleet-history-vehiclewise-reports.component';

describe('FleetHistoryVehiclewiseReportsComponent', () => {
  let component: FleetHistoryVehiclewiseReportsComponent;
  let fixture: ComponentFixture<FleetHistoryVehiclewiseReportsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FleetHistoryVehiclewiseReportsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FleetHistoryVehiclewiseReportsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
