import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupplierMovingReportComponent } from './supplier-moving-report.component';

describe('SupplierMovingReportComponent', () => {
  let component: SupplierMovingReportComponent;
  let fixture: ComponentFixture<SupplierMovingReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplierMovingReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SupplierMovingReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
