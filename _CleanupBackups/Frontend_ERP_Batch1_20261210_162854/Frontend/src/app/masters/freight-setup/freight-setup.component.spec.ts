import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FreightSetupComponent } from './freight-setup.component';

describe('FreightSetupComponent', () => {
  let component: FreightSetupComponent;
  let fixture: ComponentFixture<FreightSetupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FreightSetupComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(FreightSetupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
