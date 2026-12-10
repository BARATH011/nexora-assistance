import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LandedcostComponent } from './landedcost.component';

describe('LandedcostComponent', () => {
  let component: LandedcostComponent;
  let fixture: ComponentFixture<LandedcostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LandedcostComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LandedcostComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
