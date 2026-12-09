import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddJobWorkDeliveryComponent } from './add-job-work-delivery.component';

describe('AddJobWorkDeliveryComponent', () => {
  let component: AddJobWorkDeliveryComponent;
  let fixture: ComponentFixture<AddJobWorkDeliveryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddJobWorkDeliveryComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddJobWorkDeliveryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
