import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddLeaveRejoinComponent } from './add-leave-rejoin.component';

describe('AddLeaveRejoinComponent', () => {
  let component: AddLeaveRejoinComponent;
  let fixture: ComponentFixture<AddLeaveRejoinComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddLeaveRejoinComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddLeaveRejoinComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
