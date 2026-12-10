import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WoItemSelectionComponent } from './wo-item-selection.component';

describe('WoItemSelectionComponent', () => {
  let component: WoItemSelectionComponent;
  let fixture: ComponentFixture<WoItemSelectionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WoItemSelectionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(WoItemSelectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
