import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SerialnoSelectionComponent } from './serialno-selection.component';

describe('SerialnoSelectionComponent', () => {
  let component: SerialnoSelectionComponent;
  let fixture: ComponentFixture<SerialnoSelectionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SerialnoSelectionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SerialnoSelectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
