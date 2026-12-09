import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddreturnComponent } from './addreturn.component';

describe('AddreturnComponent', () => {
  let component: AddreturnComponent;
  let fixture: ComponentFixture<AddreturnComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddreturnComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AddreturnComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
