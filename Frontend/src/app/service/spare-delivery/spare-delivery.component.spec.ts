import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SpareDeliveryComponent } from './spare-delivery.component';

describe('SpareDeliveryComponent', () => {
  let component: SpareDeliveryComponent;
  let fixture: ComponentFixture<SpareDeliveryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SpareDeliveryComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SpareDeliveryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
