import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaintenancecarriedSheetComponent } from './maintenancecarried-sheet.component';

describe('MaintenancecarriedSheetComponent', () => {
  let component: MaintenancecarriedSheetComponent;
  let fixture: ComponentFixture<MaintenancecarriedSheetComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaintenancecarriedSheetComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MaintenancecarriedSheetComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
