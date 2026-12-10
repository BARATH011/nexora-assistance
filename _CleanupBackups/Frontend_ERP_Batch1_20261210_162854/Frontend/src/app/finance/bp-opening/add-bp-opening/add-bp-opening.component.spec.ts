import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddBpOpeningComponent } from './add-bp-opening.component';

describe('AddBpOpeningComponent', () => {
  let component: AddBpOpeningComponent;
  let fixture: ComponentFixture<AddBpOpeningComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddBpOpeningComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddBpOpeningComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
