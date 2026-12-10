import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddServiceFeedbackComponent } from './add-service-feedback.component';

describe('AddServiceFeedbackComponent', () => {
  let component: AddServiceFeedbackComponent;
  let fixture: ComponentFixture<AddServiceFeedbackComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddServiceFeedbackComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddServiceFeedbackComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
