import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindInstallCompletionComponent } from './find-install-completion.component';

describe('FindInstallCompletionComponent', () => {
  let component: FindInstallCompletionComponent;
  let fixture: ComponentFixture<FindInstallCompletionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindInstallCompletionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindInstallCompletionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
