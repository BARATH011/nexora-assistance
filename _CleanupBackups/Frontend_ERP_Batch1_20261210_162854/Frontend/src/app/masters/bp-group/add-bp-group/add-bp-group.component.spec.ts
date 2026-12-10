import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddBpGroupComponent } from './add-bp-group.component';

describe('AddBpGroupComponent', () => {
  let component: AddBpGroupComponent;
  let fixture: ComponentFixture<AddBpGroupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddBpGroupComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddBpGroupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
