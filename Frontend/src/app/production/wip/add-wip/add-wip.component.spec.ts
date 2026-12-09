import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddWipComponent } from './add-wip.component';

describe('AddWipComponent', () => {
  let component: AddWipComponent;
  let fixture: ComponentFixture<AddWipComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddWipComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddWipComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
