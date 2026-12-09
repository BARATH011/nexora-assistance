import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LowStockAlertReportComponent } from './low-stock-alert-report.component';

describe('LowStockAlertReportComponent', () => {
  let component: LowStockAlertReportComponent;
  let fixture: ComponentFixture<LowStockAlertReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LowStockAlertReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LowStockAlertReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
