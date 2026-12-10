import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindChecklistComponent } from './find-checklist.component';

describe('FindChecklistComponent', () => {
  let component: FindChecklistComponent;
  let fixture: ComponentFixture<FindChecklistComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindChecklistComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindChecklistComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
