import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DailyprodItemReportComponent } from './daily-prod-item-reports.component';

describe('DailyprodItemReportComponent', () => {
  let component: DailyprodItemReportComponent;
  let fixture: ComponentFixture<DailyprodItemReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DailyprodItemReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DailyprodItemReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
