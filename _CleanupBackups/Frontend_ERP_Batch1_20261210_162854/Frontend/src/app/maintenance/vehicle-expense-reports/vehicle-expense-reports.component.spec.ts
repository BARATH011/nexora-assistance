import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VehicleExpenseReportsComponent } from './vehicle-expense-reports.component';

describe('VehicleExpenseReportsComponent', () => {
  let component: VehicleExpenseReportsComponent;
  let fixture: ComponentFixture<VehicleExpenseReportsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VehicleExpenseReportsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VehicleExpenseReportsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
