import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindenquiryComponent } from './findenquiry.component';

describe('FindenquiryComponent', () => {
  let component: FindenquiryComponent;
  let fixture: ComponentFixture<FindenquiryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindenquiryComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(FindenquiryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
