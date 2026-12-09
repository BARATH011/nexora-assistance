import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddGlOpeningComponent } from './add-gl-opening.component';

describe('AddGlOpeningComponent', () => {
  let component: AddGlOpeningComponent;
  let fixture: ComponentFixture<AddGlOpeningComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddGlOpeningComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddGlOpeningComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
