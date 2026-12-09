import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JoborderAmendmentComponent } from './joborder-amendment.component';

describe('JoborderAmendmentComponent', () => {
  let component: JoborderAmendmentComponent;
  let fixture: ComponentFixture<JoborderAmendmentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JoborderAmendmentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(JoborderAmendmentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
