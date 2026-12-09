import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaterialConsolatedReportComponent } from './material-consolated-report.component';

describe('MaterialConsolatedReportComponent', () => {
  let component: MaterialConsolatedReportComponent;
  let fixture: ComponentFixture<MaterialConsolatedReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaterialConsolatedReportComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MaterialConsolatedReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
