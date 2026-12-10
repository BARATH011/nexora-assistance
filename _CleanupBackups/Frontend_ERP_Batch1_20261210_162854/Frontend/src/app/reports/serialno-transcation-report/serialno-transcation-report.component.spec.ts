import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SerialnoTranscationReportComponent } from './serialno-transcation-report.component';

describe('SerialnoTranscationReportComponent', () => {
  let component: SerialnoTranscationReportComponent;
  let fixture: ComponentFixture<SerialnoTranscationReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SerialnoTranscationReportComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(SerialnoTranscationReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
