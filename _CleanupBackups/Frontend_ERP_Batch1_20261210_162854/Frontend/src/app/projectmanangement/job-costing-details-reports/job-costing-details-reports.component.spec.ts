import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JobCostingDetailsReportsComponent } from './job-costing-details-reports.component';

describe('JobCostingDetailsReportsComponent', () => {
  let component: JobCostingDetailsReportsComponent;
  let fixture: ComponentFixture<JobCostingDetailsReportsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JobCostingDetailsReportsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(JobCostingDetailsReportsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
