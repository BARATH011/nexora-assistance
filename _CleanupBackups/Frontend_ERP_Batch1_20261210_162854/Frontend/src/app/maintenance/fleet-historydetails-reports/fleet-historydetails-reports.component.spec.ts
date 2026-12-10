import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FleetHistorydetailsReportsComponent } from './fleet-historydetails-reports.component';

describe('FleetHistorydetailsReportsComponent', () => {
  let component: FleetHistorydetailsReportsComponent;
  let fixture: ComponentFixture<FleetHistorydetailsReportsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FleetHistorydetailsReportsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FleetHistorydetailsReportsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
