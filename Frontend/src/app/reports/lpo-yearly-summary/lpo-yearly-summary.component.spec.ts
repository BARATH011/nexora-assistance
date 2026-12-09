import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LpoYearlySummaryComponent } from './lpo-yearly-summary.component';

describe('LpoYearlySummaryComponent', () => {
  let component: LpoYearlySummaryComponent;
  let fixture: ComponentFixture<LpoYearlySummaryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LpoYearlySummaryComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LpoYearlySummaryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
