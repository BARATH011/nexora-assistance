import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddSpareDeliveryComponent } from './add-spare-delivery.component';

describe('AddSpareDeliveryComponent', () => {
  let component: AddSpareDeliveryComponent;
  let fixture: ComponentFixture<AddSpareDeliveryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddSpareDeliveryComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddSpareDeliveryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
