import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GlAccountDeterminationComponent } from './gl-account-determination.component';

describe('GlAccountDeterminationComponent', () => {
  let component: GlAccountDeterminationComponent;
  let fixture: ComponentFixture<GlAccountDeterminationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GlAccountDeterminationComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GlAccountDeterminationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
