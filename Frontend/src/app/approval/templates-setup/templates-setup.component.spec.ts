import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TemplatesSetupComponent } from './templates-setup.component';

describe('TemplatesSetupComponent', () => {
  let component: TemplatesSetupComponent;
  let fixture: ComponentFixture<TemplatesSetupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TemplatesSetupComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TemplatesSetupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
