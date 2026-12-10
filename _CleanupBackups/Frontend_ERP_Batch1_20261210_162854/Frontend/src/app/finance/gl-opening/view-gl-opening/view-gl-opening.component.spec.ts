import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewGlOpeningComponent } from './view-gl-opening.component';

describe('ViewGlOpeningComponent', () => {
  let component: ViewGlOpeningComponent;
  let fixture: ComponentFixture<ViewGlOpeningComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewGlOpeningComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewGlOpeningComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
