import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SalesDeliveryReportComponent } from './sales-delivery-report.component';

describe('SalesDeliveryReportComponent', () => {
  let component: SalesDeliveryReportComponent;
  let fixture: ComponentFixture<SalesDeliveryReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SalesDeliveryReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SalesDeliveryReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
