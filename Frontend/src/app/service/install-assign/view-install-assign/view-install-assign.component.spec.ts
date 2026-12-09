import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewInstallAssignComponent } from './view-install-assign.component';

describe('ViewInstallAssignComponent', () => {
  let component: ViewInstallAssignComponent;
  let fixture: ComponentFixture<ViewInstallAssignComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewInstallAssignComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewInstallAssignComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
