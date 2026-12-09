import { ComponentFixture, TestBed } from '@angular/core/testing';

import { IncomingPaymentsReportComponent } from './incoming-payments-report.component';

describe('IncomingPaymentsReportComponent', () => {
  let component: IncomingPaymentsReportComponent;
  let fixture: ComponentFixture<IncomingPaymentsReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IncomingPaymentsReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(IncomingPaymentsReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
