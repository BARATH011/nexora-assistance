import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExpenditureBranchwiseReportComponent } from './expenditure-branchwise-report.component';

describe('ExpenditureBranchwiseReportComponent', () => {
  let component: ExpenditureBranchwiseReportComponent;
  let fixture: ComponentFixture<ExpenditureBranchwiseReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExpenditureBranchwiseReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ExpenditureBranchwiseReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
