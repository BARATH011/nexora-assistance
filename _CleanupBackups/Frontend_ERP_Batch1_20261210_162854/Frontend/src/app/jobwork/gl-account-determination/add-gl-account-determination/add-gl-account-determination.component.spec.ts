import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddGlAccountDeterminationComponent } from './add-gl-account-determination.component';

describe('AddGlAccountDeterminationComponent', () => {
  let component: AddGlAccountDeterminationComponent;
  let fixture: ComponentFixture<AddGlAccountDeterminationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddGlAccountDeterminationComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddGlAccountDeterminationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
