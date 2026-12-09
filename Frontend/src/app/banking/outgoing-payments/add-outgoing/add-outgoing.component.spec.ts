import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddOutgoingComponent } from './add-outgoing.component';

describe('AddOutgoingComponent', () => {
  let component: AddOutgoingComponent;
  let fixture: ComponentFixture<AddOutgoingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddOutgoingComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AddOutgoingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
