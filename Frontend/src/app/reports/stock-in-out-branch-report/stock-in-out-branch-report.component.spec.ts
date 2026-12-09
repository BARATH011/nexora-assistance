import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StockInOutBranchReportComponent } from './stock-in-out-branch-report.component';

describe('StockInOutBranchReportComponent', () => {
  let component: StockInOutBranchReportComponent;
  let fixture: ComponentFixture<StockInOutBranchReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StockInOutBranchReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StockInOutBranchReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
