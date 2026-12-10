import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JobOrderGrnComponent } from './job-order-grn.component';

describe('JobOrderGrnComponent', () => {
  let component: JobOrderGrnComponent;
  let fixture: ComponentFixture<JobOrderGrnComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JobOrderGrnComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(JobOrderGrnComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
