import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddLandedcostComponent } from './add-landedcost.component';

describe('AddLandedcostComponent', () => {
  let component: AddLandedcostComponent;
  let fixture: ComponentFixture<AddLandedcostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddLandedcostComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddLandedcostComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
