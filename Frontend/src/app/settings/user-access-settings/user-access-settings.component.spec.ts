import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UserAccessSettingsComponent } from './user-access-settings.component';

describe('UserAccessSettingsComponent', () => {
  let component: UserAccessSettingsComponent;
  let fixture: ComponentFixture<UserAccessSettingsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserAccessSettingsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(UserAccessSettingsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
