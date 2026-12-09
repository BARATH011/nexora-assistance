import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubmenuUseraccessComponent } from './submenu-useraccess.component';

describe('SubmenuUseraccessComponent', () => {
  let component: SubmenuUseraccessComponent;
  let fixture: ComponentFixture<SubmenuUseraccessComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubmenuUseraccessComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubmenuUseraccessComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
