import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddDocnumberComponent } from './add-docnumber.component';

describe('AddDocnumberComponent', () => {
  let component: AddDocnumberComponent;
  let fixture: ComponentFixture<AddDocnumberComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddDocnumberComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AddDocnumberComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
