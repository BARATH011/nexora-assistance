import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindOpertaionMachineComponent } from './find-opertaion-machine.component';

describe('FindOpertaionMachineComponent', () => {
  let component: FindOpertaionMachineComponent;
  let fixture: ComponentFixture<FindOpertaionMachineComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindOpertaionMachineComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindOpertaionMachineComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
