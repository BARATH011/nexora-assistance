import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LpoDetailsComponent } from './lpo-details.component';

describe('LpoDetailsComponent', () => {
  let component: LpoDetailsComponent;
  let fixture: ComponentFixture<LpoDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LpoDetailsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LpoDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
