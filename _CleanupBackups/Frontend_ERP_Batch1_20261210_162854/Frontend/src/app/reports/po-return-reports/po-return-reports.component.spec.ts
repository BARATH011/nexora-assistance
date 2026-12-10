import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PoReturnReportsComponent } from './po-return-reports.component';

describe('PoReturnReportsComponent', () => {
  let component: PoReturnReportsComponent;
  let fixture: ComponentFixture<PoReturnReportsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PoReturnReportsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PoReturnReportsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
