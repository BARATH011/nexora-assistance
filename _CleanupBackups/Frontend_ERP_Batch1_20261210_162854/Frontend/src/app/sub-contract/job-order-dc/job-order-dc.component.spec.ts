import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JobOrderDcComponent } from './job-order-dc.component';

describe('JobOrderDcComponent', () => {
  let component: JobOrderDcComponent;
  let fixture: ComponentFixture<JobOrderDcComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JobOrderDcComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(JobOrderDcComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
