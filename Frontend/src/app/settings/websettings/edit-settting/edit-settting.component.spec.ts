import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EditSetttingComponent } from './edit-settting.component';

describe('EditSetttingComponent', () => {
  let component: EditSetttingComponent;
  let fixture: ComponentFixture<EditSetttingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditSetttingComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(EditSetttingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
