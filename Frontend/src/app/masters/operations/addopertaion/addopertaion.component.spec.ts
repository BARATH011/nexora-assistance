import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddopertaionComponent } from './addopertaion.component';

describe('AddopertaionComponent', () => {
  let component: AddopertaionComponent;
  let fixture: ComponentFixture<AddopertaionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddopertaionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddopertaionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
