import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FuelSummaryReportsComponent } from './fuel-summary-reports.component';

describe('FuelSummaryReportsComponent', () => {
  let component: FuelSummaryReportsComponent;
  let fixture: ComponentFixture<FuelSummaryReportsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FuelSummaryReportsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FuelSummaryReportsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
