import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LpoMonthlySummaryComponent } from './lpo-monthly-summary.component';

describe('LpoMonthlySummaryComponent', () => {
  let component: LpoMonthlySummaryComponent;
  let fixture: ComponentFixture<LpoMonthlySummaryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LpoMonthlySummaryComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LpoMonthlySummaryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
