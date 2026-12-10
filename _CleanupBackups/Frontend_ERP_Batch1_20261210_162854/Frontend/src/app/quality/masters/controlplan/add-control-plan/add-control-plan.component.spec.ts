import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddControlPlanComponent } from './add-control-plan.component';

describe('AddControlPlanComponent', () => {
  let component: AddControlPlanComponent;
  let fixture: ComponentFixture<AddControlPlanComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddControlPlanComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddControlPlanComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
