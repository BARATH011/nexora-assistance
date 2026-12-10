import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FuelDistributionComponent } from './fuel-distribution.component';

describe('FuelDistributionComponent', () => {
  let component: FuelDistributionComponent;
  let fixture: ComponentFixture<FuelDistributionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FuelDistributionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FuelDistributionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
