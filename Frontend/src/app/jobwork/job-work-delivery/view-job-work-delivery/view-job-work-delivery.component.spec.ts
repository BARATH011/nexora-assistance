import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewJobWorkDeliveryComponent } from './view-job-work-delivery.component';

describe('ViewJobWorkDeliveryComponent', () => {
  let component: ViewJobWorkDeliveryComponent;
  let fixture: ComponentFixture<ViewJobWorkDeliveryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewJobWorkDeliveryComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewJobWorkDeliveryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
