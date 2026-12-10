import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddInstallCompletionComponent } from './add-install-completion.component';

describe('AddInstallCompletionComponent', () => {
  let component: AddInstallCompletionComponent;
  let fixture: ComponentFixture<AddInstallCompletionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddInstallCompletionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddInstallCompletionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
