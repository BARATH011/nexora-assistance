import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JobEstimateComponent } from './job-estimate.component';

describe('JobEstimateComponent', () => {
  let component: JobEstimateComponent;
  let fixture: ComponentFixture<JobEstimateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JobEstimateComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(JobEstimateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
