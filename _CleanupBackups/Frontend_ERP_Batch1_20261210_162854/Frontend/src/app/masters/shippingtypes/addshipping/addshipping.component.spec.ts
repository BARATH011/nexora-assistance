import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddshippingComponent } from './addshipping.component';

describe('AddshippingComponent', () => {
  let component: AddshippingComponent;
  let fixture: ComponentFixture<AddshippingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddshippingComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddshippingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
