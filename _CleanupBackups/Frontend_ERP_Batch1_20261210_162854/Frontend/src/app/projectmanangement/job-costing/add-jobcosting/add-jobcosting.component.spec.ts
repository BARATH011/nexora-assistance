import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddJobcostingComponent } from './add-jobcosting.component';

describe('AddJobcostingComponent', () => {
  let component: AddJobcostingComponent;
  let fixture: ComponentFixture<AddJobcostingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddJobcostingComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddJobcostingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
