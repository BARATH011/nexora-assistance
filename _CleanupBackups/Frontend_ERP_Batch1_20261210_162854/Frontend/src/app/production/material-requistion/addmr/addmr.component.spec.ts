import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddmrComponent } from './addmr.component';

describe('AddmrComponent', () => {
  let component: AddmrComponent;
  let fixture: ComponentFixture<AddmrComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddmrComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddmrComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
