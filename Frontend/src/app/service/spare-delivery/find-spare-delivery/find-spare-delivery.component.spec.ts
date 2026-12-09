import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindSpareDeliveryComponent } from './find-spare-delivery.component';

describe('FindSpareDeliveryComponent', () => {
  let component: FindSpareDeliveryComponent;
  let fixture: ComponentFixture<FindSpareDeliveryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindSpareDeliveryComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindSpareDeliveryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
