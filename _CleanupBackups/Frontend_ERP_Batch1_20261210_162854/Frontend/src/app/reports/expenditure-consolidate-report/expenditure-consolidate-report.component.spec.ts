import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExpenditureConsolidateReportComponent } from './expenditure-consolidate-report.component';

describe('ExpenditureConsolidateReportComponent', () => {
  let component: ExpenditureConsolidateReportComponent;
  let fixture: ComponentFixture<ExpenditureConsolidateReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExpenditureConsolidateReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ExpenditureConsolidateReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
