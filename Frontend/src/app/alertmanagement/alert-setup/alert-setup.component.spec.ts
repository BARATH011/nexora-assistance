import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AlertSetupComponent } from './alert-setup.component';

describe('AlertSetupComponent', () => {
  let component: AlertSetupComponent;
  let fixture: ComponentFixture<AlertSetupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AlertSetupComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AlertSetupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
