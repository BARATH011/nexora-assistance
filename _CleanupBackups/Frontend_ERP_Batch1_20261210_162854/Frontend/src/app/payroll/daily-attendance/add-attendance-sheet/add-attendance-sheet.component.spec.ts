import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddAttendanceSheetComponent } from './add-attendance-sheet.component';

describe('AddAttendanceSheetComponent', () => {
  let component: AddAttendanceSheetComponent;
  let fixture: ComponentFixture<AddAttendanceSheetComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddAttendanceSheetComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddAttendanceSheetComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
