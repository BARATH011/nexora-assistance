import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddPayelmComponent } from './add-payelm.component';

describe('AddPayelmComponent', () => {
  let component: AddPayelmComponent;
  let fixture: ComponentFixture<AddPayelmComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddPayelmComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddPayelmComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
