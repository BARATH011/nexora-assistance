import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewMonthlyAttendanceComponent } from './view-monthly-attendance.component';

describe('ViewMonthlyAttendanceComponent', () => {
  let component: ViewMonthlyAttendanceComponent;
  let fixture: ComponentFixture<ViewMonthlyAttendanceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewMonthlyAttendanceComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewMonthlyAttendanceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
