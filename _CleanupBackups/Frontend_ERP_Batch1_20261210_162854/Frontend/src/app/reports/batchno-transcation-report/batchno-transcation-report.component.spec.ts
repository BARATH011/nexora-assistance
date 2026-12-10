import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BatchnoTranscationReportComponent } from './batchno-transcation-report.component';

describe('BatchnoTranscationReportComponent', () => {
  let component: BatchnoTranscationReportComponent;
  let fixture: ComponentFixture<BatchnoTranscationReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BatchnoTranscationReportComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(BatchnoTranscationReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
