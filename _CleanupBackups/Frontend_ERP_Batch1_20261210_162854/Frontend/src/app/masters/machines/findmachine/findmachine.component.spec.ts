import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindmachineComponent } from './findmachine.component';

describe('FindmachineComponent', () => {
  let component: FindmachineComponent;
  let fixture: ComponentFixture<FindmachineComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindmachineComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindmachineComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
