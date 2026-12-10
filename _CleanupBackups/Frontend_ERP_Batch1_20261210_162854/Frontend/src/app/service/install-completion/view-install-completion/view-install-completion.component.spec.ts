import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewInstallCompletionComponent } from './view-install-completion.component';

describe('ViewInstallCompletionComponent', () => {
  let component: ViewInstallCompletionComponent;
  let fixture: ComponentFixture<ViewInstallCompletionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewInstallCompletionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewInstallCompletionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
