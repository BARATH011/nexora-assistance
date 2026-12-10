import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewPreInstallCheckComponent } from './view-pre-install-check.component';

describe('ViewPreInstallCheckComponent', () => {
  let component: ViewPreInstallCheckComponent;
  let fixture: ComponentFixture<ViewPreInstallCheckComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewPreInstallCheckComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewPreInstallCheckComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
