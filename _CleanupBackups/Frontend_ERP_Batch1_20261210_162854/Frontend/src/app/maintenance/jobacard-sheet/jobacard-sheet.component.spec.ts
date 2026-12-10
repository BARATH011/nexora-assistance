import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JobacardSheetComponent } from './jobacard-sheet.component';

describe('JobacardSheetComponent', () => {
  let component: JobacardSheetComponent;
  let fixture: ComponentFixture<JobacardSheetComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JobacardSheetComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(JobacardSheetComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
