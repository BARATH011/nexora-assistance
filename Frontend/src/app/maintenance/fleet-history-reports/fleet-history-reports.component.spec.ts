import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FleetHistoryReportsComponent } from './fleet-history-reports.component';

describe('FleetHistoryReportsComponent', () => {
  let component: FleetHistoryReportsComponent;
  let fixture: ComponentFixture<FleetHistoryReportsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FleetHistoryReportsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FleetHistoryReportsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
