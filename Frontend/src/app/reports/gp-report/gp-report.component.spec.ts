import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GPReportComponent } from './gp-report.component';

describe('GPReportComponent', () => {
  let component: GPReportComponent;
  let fixture: ComponentFixture<GPReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GPReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GPReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
