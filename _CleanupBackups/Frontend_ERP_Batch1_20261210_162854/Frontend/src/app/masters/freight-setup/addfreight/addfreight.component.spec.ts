import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddfreightComponent } from './addfreight.component';

describe('AddfreightComponent', () => {
  let component: AddfreightComponent;
  let fixture: ComponentFixture<AddfreightComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddfreightComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AddfreightComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
