import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JobworkOutstandingReportComponent } from './jobwork-outstanding-report.component';

describe('JobworkOutstandingReportComponent', () => {
  let component: JobworkOutstandingReportComponent;
  let fixture: ComponentFixture<JobworkOutstandingReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JobworkOutstandingReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(JobworkOutstandingReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
