import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SparepartsUsageDetailsComponent } from './spareparts-usage-details.component';

describe('SparepartsUsageDetailsComponent', () => {
  let component: SparepartsUsageDetailsComponent;
  let fixture: ComponentFixture<SparepartsUsageDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SparepartsUsageDetailsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SparepartsUsageDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
