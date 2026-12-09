import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddexchangeRateComponent } from './addexchange-rate.component';

describe('AddexchangeRateComponent', () => {
  let component: AddexchangeRateComponent;
  let fixture: ComponentFixture<AddexchangeRateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddexchangeRateComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddexchangeRateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
