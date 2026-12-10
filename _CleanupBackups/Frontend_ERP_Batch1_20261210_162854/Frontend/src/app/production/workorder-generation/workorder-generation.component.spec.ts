import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WorkorderGenerationComponent } from './workorder-generation.component';

describe('WorkorderGenerationComponent', () => {
  let component: WorkorderGenerationComponent;
  let fixture: ComponentFixture<WorkorderGenerationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WorkorderGenerationComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(WorkorderGenerationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
