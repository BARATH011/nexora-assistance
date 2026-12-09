import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddLogSheetComponent } from './add-log-sheet.component';

describe('AddLogSheetComponent', () => {
  let component: AddLogSheetComponent;
  let fixture: ComponentFixture<AddLogSheetComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddLogSheetComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddLogSheetComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
