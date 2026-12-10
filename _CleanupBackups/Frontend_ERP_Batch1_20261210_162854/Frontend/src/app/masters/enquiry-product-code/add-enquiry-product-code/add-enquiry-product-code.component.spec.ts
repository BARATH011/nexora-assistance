import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AddEnquiryProductCodeComponent } from './add-enquiry-product-code.component';

describe('AddEnquiryProductCodeComponent', () => {
  let component: AddEnquiryProductCodeComponent;
  let fixture: ComponentFixture<AddEnquiryProductCodeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AddEnquiryProductCodeComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AddEnquiryProductCodeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
