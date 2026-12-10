import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PmChecklistComponent } from './pm-checklist.component';

describe('PmChecklistComponent', () => {
  let component: PmChecklistComponent;
  let fixture: ComponentFixture<PmChecklistComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PmChecklistComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PmChecklistComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
