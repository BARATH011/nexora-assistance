import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddInwardInspectionComponent } from './add-inward-inspection.component';

describe('AddInwardInspectionComponent', () => {
  let component: AddInwardInspectionComponent;
  let fixture: ComponentFixture<AddInwardInspectionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddInwardInspectionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddInwardInspectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
