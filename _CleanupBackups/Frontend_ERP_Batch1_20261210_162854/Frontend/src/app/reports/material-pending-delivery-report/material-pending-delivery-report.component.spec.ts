import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaterialPendingDeliveryReportComponent } from './material-pending-delivery-report.component';

describe('MaterialPendingDeliveryReportComponent', () => {
  let component: MaterialPendingDeliveryReportComponent;
  let fixture: ComponentFixture<MaterialPendingDeliveryReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaterialPendingDeliveryReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MaterialPendingDeliveryReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
