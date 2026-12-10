import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SalesOrderQtyReportComponent } from './sales-order-qty-report.component';

describe('SalesOrderQtyReportComponent', () => {
  let component: SalesOrderQtyReportComponent;
  let fixture: ComponentFixture<SalesOrderQtyReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SalesOrderQtyReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SalesOrderQtyReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
