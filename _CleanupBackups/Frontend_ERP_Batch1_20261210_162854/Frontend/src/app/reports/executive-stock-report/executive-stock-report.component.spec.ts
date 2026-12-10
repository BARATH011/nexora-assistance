import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExecutiveStockReportComponent } from './executive-stock-report.component';

describe('ExecutiveStockReportComponent', () => {
  let component: ExecutiveStockReportComponent;
  let fixture: ComponentFixture<ExecutiveStockReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExecutiveStockReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ExecutiveStockReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
