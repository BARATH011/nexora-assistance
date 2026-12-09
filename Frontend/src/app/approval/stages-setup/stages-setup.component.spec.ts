import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StagesSetupComponent } from './stages-setup.component';

describe('StagesSetupComponent', () => {
  let component: StagesSetupComponent;
  let fixture: ComponentFixture<StagesSetupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StagesSetupComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StagesSetupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
