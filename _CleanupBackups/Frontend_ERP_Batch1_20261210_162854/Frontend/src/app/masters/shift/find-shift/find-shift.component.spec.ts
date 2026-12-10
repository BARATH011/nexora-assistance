import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindShiftComponent } from './find-shift.component';

describe('FindShiftComponent', () => {
  let component: FindShiftComponent;
  let fixture: ComponentFixture<FindShiftComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindShiftComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindShiftComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
