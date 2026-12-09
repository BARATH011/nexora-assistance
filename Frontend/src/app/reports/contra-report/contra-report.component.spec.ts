import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ContraReportComponent } from './contra-report.component';

describe('ContraReportComponent', () => {
  let component: ContraReportComponent;
  let fixture: ComponentFixture<ContraReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContraReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ContraReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
