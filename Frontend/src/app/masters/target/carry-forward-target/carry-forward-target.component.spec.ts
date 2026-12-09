import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CarryForwardTargetComponent } from './carry-forward-target.component';

describe('CarryForwardTargetComponent', () => {
  let component: CarryForwardTargetComponent;
  let fixture: ComponentFixture<CarryForwardTargetComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [CarryForwardTargetComponent]
    })
      .compileComponents();

    fixture = TestBed.createComponent(CarryForwardTargetComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});