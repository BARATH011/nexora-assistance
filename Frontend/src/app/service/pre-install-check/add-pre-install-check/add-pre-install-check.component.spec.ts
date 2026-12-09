import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddPreInstallCheckComponent } from './add-pre-install-check.component';

describe('AddPreInstallCheckComponent', () => {
  let component: AddPreInstallCheckComponent;
  let fixture: ComponentFixture<AddPreInstallCheckComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddPreInstallCheckComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddPreInstallCheckComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
