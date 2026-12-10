import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SalesInvoiceBranchReportComponent } from './sales-invoice-branch-report.component';

describe('SalesInvoiceBranchReportComponent', () => {
  let component: SalesInvoiceBranchReportComponent;
  let fixture: ComponentFixture<SalesInvoiceBranchReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SalesInvoiceBranchReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SalesInvoiceBranchReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
