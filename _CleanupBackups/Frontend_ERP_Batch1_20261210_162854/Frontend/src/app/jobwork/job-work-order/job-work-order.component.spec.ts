import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JobWorkOrderComponent } from './job-work-order.component';

describe('JobWorkOrderComponent', () => {
  let component: JobWorkOrderComponent;
  let fixture: ComponentFixture<JobWorkOrderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JobWorkOrderComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(JobWorkOrderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
