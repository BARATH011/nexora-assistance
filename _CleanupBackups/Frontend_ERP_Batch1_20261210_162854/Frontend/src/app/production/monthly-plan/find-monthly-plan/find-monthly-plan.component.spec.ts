import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindMonthlyPlanComponent } from './find-monthly-plan.component';

describe('FindMonthlyPlanComponent', () => {
  let component: FindMonthlyPlanComponent;
  let fixture: ComponentFixture<FindMonthlyPlanComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindMonthlyPlanComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindMonthlyPlanComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
