import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SalesOrderBranchReportComponent } from './sales-order-branch-report.component';

describe('SalesOrderBranchReportComponent', () => {
  let component: SalesOrderBranchReportComponent;
  let fixture: ComponentFixture<SalesOrderBranchReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SalesOrderBranchReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SalesOrderBranchReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
