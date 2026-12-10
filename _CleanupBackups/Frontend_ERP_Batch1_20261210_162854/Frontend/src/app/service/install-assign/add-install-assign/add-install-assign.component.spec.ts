import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddInstallAssignComponent } from './add-install-assign.component';

describe('AddInstallAssignComponent', () => {
  let component: AddInstallAssignComponent;
  let fixture: ComponentFixture<AddInstallAssignComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddInstallAssignComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddInstallAssignComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
