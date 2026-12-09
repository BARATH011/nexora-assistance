import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddPayrollProcessComponent } from './add-payroll-process.component';

describe('AddPayrollProcessComponent', () => {
  let component: AddPayrollProcessComponent;
  let fixture: ComponentFixture<AddPayrollProcessComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddPayrollProcessComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddPayrollProcessComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
