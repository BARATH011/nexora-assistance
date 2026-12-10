import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddTankerFuelComponent } from './add-tanker-fuel.component';

describe('AddTankerFuelComponent', () => {
  let component: AddTankerFuelComponent;
  let fixture: ComponentFixture<AddTankerFuelComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddTankerFuelComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddTankerFuelComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
