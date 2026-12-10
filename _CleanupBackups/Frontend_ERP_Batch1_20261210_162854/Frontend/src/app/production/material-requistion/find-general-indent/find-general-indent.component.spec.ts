import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindGeneralIndentComponent } from './find-general-indent.component';

describe('FindGeneralIndentComponent', () => {
  let component: FindGeneralIndentComponent;
  let fixture: ComponentFixture<FindGeneralIndentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindGeneralIndentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindGeneralIndentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
