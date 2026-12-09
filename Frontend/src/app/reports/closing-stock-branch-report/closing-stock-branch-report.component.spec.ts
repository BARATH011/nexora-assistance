import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClosingStockBranchReportComponent } from './closing-stock-branch-report.component';

describe('ClosingStockBranchReportComponent', () => {
  let component: ClosingStockBranchReportComponent;
  let fixture: ComponentFixture<ClosingStockBranchReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClosingStockBranchReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ClosingStockBranchReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
