import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddItemConversionComponent } from './add-item-conversion.component';

describe('AddItemConversionComponent', () => {
  let component: AddItemConversionComponent;
  let fixture: ComponentFixture<AddItemConversionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddItemConversionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddItemConversionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
