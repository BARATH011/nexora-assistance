import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GlOpeningComponent } from './gl-opening.component';

describe('GlOpeningComponent', () => {
  let component: GlOpeningComponent;
  let fixture: ComponentFixture<GlOpeningComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GlOpeningComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GlOpeningComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
