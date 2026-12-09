import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JobcardDetailsReportsComponent } from './jobcard-details-reports.component';

describe('JobcardDetailsReportsComponent', () => {
  let component: JobcardDetailsReportsComponent;
  let fixture: ComponentFixture<JobcardDetailsReportsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JobcardDetailsReportsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(JobcardDetailsReportsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
