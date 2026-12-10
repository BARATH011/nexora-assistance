import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PreInstallCheckComponent } from './pre-install-check.component';

describe('PreInstallCheckComponent', () => {
  let component: PreInstallCheckComponent;
  let fixture: ComponentFixture<PreInstallCheckComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PreInstallCheckComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PreInstallCheckComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
