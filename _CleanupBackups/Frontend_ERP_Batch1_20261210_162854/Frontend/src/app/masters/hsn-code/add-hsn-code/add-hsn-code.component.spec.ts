import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddHsnCodeComponent } from './add-hsn-code.component';

describe('AddHsnCodeComponent', () => {
  let component: AddHsnCodeComponent;
  let fixture: ComponentFixture<AddHsnCodeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddHsnCodeComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddHsnCodeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
