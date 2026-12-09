import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { FormsModule } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { NewFinancialYearModalComponent } from './new-financial-year-modal.component';

describe('NewFinancialYearModalComponent', () => {
  let component: NewFinancialYearModalComponent;
  let fixture: ComponentFixture<NewFinancialYearModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, FormsModule],
      declarations: [NewFinancialYearModalComponent],
      providers: [
        NgbActiveModal,
        {
          provide: ToastrService,
          useValue: {
            success: jasmine.createSpy('success'),
            error: jasmine.createSpy('error')
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(NewFinancialYearModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should automatically set start_date and end_date when 2027-2028 is entered', () => {
    component.model.name = '2027-2028';
    component.onNameChange();
    expect(component.model.start_date).toBe('2027-04-01');
    expect(component.model.end_date).toBe('2028-03-31');
  });

  it('should handle short format like 2029-30', () => {
    component.model.name = '2029-30';
    component.onNameChange();
    expect(component.model.start_date).toBe('2029-04-01');
    expect(component.model.end_date).toBe('2030-03-31');
  });
});
