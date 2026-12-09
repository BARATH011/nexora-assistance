import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VehicleEquipmentReportsComponent } from './vehicle-equipment-reports.component';

describe('VehicleEquipmentReportsComponent', () => {
  let component: VehicleEquipmentReportsComponent;
  let fixture: ComponentFixture<VehicleEquipmentReportsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VehicleEquipmentReportsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VehicleEquipmentReportsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
