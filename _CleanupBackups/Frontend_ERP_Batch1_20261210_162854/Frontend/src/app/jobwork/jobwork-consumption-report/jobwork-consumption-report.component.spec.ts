import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JobworkConsumptionReportComponent } from './jobwork-consumption-report.component';

describe('JobworkConsumptionReportComponent', () => {
  let component: JobworkConsumptionReportComponent;
  let fixture: ComponentFixture<JobworkConsumptionReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JobworkConsumptionReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(JobworkConsumptionReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
