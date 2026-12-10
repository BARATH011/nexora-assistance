import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InstallCompletionComponent } from './install-completion.component';

describe('InstallCompletionComponent', () => {
  let component: InstallCompletionComponent;
  let fixture: ComponentFixture<InstallCompletionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InstallCompletionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InstallCompletionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
