import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EnquiryProductCodeComponent } from './enquiry-product-code.component';

describe('EnquiryProductCodeComponent', () => {
  let component: EnquiryProductCodeComponent;
  let fixture: ComponentFixture<EnquiryProductCodeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [EnquiryProductCodeComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(EnquiryProductCodeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
