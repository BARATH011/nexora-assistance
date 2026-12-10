import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PeriodIndicatorComponent } from './period-indicator.component';

describe('PeriodIndicatorComponent', () => {
  let component: PeriodIndicatorComponent;
  let fixture: ComponentFixture<PeriodIndicatorComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PeriodIndicatorComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(PeriodIndicatorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
