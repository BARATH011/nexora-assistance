import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SalesOrderConsolidateReportComponent } from './sales-order-consolidate-report.component';

describe('SalesOrderConsolidateReportComponent', () => {
  let component: SalesOrderConsolidateReportComponent;
  let fixture: ComponentFixture<SalesOrderConsolidateReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SalesOrderConsolidateReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SalesOrderConsolidateReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
