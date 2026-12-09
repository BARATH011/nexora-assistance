import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JobWorkDeliveryComponent } from './job-work-delivery.component';

describe('JobWorkDeliveryComponent', () => {
  let component: JobWorkDeliveryComponent;
  let fixture: ComponentFixture<JobWorkDeliveryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JobWorkDeliveryComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(JobWorkDeliveryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
