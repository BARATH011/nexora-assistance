import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddLeaveAppComponent } from './add-leave-app.component';

describe('AddLeaveAppComponent', () => {
  let component: AddLeaveAppComponent;
  let fixture: ComponentFixture<AddLeaveAppComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddLeaveAppComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddLeaveAppComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
