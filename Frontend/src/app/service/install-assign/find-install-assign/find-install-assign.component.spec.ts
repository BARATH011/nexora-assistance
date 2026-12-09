import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindInstallAssignComponent } from './find-install-assign.component';

describe('FindInstallAssignComponent', () => {
  let component: FindInstallAssignComponent;
  let fixture: ComponentFixture<FindInstallAssignComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindInstallAssignComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindInstallAssignComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
