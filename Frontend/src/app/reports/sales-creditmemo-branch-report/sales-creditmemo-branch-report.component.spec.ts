import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SalesCreditmemoBranchReportComponent } from './sales-creditmemo-branch-report.component';

describe('SalesCreditmemoBranchReportComponent', () => {
  let component: SalesCreditmemoBranchReportComponent;
  let fixture: ComponentFixture<SalesCreditmemoBranchReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SalesCreditmemoBranchReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SalesCreditmemoBranchReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
