import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddMonthlyplanComponent } from './add-monthlyplan.component';

describe('AddMonthlyplanComponent', () => {
  let component: AddMonthlyplanComponent;
  let fixture: ComponentFixture<AddMonthlyplanComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddMonthlyplanComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddMonthlyplanComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
