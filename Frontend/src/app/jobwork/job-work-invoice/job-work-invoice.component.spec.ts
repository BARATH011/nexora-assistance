import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JobWorkInvoiceComponent } from './job-work-invoice.component';

describe('JobWorkInvoiceComponent', () => {
  let component: JobWorkInvoiceComponent;
  let fixture: ComponentFixture<JobWorkInvoiceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JobWorkInvoiceComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(JobWorkInvoiceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
