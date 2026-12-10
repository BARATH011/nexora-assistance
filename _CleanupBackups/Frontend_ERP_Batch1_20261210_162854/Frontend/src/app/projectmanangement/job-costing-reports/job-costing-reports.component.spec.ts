import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JobCostingReportsComponent } from './job-costing-reports.component';

describe('JobCostingReportsComponent', () => {
  let component: JobCostingReportsComponent;
  let fixture: ComponentFixture<JobCostingReportsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JobCostingReportsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(JobCostingReportsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
