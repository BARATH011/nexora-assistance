import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MachineCategoryComponent } from './machine-category.component';

describe('MachineCategoryComponent', () => {
  let component: MachineCategoryComponent;
  let fixture: ComponentFixture<MachineCategoryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MachineCategoryComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MachineCategoryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
