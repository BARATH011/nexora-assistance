import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InstallAssignComponent } from './install-assign.component';

describe('InstallAssignComponent', () => {
  let component: InstallAssignComponent;
  let fixture: ComponentFixture<InstallAssignComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InstallAssignComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InstallAssignComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
