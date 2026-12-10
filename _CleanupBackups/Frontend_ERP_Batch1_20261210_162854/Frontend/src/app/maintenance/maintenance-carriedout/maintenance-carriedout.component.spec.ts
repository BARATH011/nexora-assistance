import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaintenanceCarriedoutComponent } from './maintenance-carriedout.component';

describe('MaintenanceCarriedoutComponent', () => {
  let component: MaintenanceCarriedoutComponent;
  let fixture: ComponentFixture<MaintenanceCarriedoutComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaintenanceCarriedoutComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MaintenanceCarriedoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
