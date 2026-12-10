import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindBranchComponent } from './find-branch.component';

describe('FindBranchComponent', () => {
  let component: FindBranchComponent;
  let fixture: ComponentFixture<FindBranchComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindBranchComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindBranchComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
