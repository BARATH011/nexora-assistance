import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OutgoingPaymentsReportComponent } from './outgoing-payments-report.component';

describe('OutgoingPaymentsReportComponent', () => {
  let component: OutgoingPaymentsReportComponent;
  let fixture: ComponentFixture<OutgoingPaymentsReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OutgoingPaymentsReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OutgoingPaymentsReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
