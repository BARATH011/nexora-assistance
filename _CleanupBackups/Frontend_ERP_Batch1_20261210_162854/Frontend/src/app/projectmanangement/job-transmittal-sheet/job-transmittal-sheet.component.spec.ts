import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JobTransmittalSheetComponent } from './job-transmittal-sheet.component';

describe('JobTransmittalSheetComponent', () => {
  let component: JobTransmittalSheetComponent;
  let fixture: ComponentFixture<JobTransmittalSheetComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JobTransmittalSheetComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(JobTransmittalSheetComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
