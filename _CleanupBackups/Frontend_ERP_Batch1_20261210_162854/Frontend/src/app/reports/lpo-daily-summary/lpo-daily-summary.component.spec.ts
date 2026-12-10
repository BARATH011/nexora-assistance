import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LpoDailySummaryComponent } from './lpo-daily-summary.component';

describe('LpoDailySummaryComponent', () => {
  let component: LpoDailySummaryComponent;
  let fixture: ComponentFixture<LpoDailySummaryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LpoDailySummaryComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LpoDailySummaryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
