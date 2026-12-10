import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SalesEnquiryBranchReportComponent } from './sales-enquiry-branch-report.component';

describe('SalesEnquiryBranchReportComponent', () => {
  let component: SalesEnquiryBranchReportComponent;
  let fixture: ComponentFixture<SalesEnquiryBranchReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SalesEnquiryBranchReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SalesEnquiryBranchReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
