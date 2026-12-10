import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SalesOrderRegisterReportComponent } from './sales-order-register-report.component';

describe('SalesOrderRegisterReportComponent', () => {
  let component: SalesOrderRegisterReportComponent;
  let fixture: ComponentFixture<SalesOrderRegisterReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SalesOrderRegisterReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SalesOrderRegisterReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
