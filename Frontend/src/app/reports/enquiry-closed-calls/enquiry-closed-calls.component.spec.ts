import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EnquiryClosedCallsComponent } from './enquiry-closed-calls.component';

describe('EnquiryClosedCallsComponent', () => {
  let component: EnquiryClosedCallsComponent;
  let fixture: ComponentFixture<EnquiryClosedCallsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EnquiryClosedCallsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EnquiryClosedCallsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
