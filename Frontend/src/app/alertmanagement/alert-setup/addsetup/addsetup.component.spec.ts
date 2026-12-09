import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddsetupComponent } from './addsetup.component';

describe('AddsetupComponent', () => {
  let component: AddsetupComponent;
  let fixture: ComponentFixture<AddsetupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddsetupComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddsetupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
