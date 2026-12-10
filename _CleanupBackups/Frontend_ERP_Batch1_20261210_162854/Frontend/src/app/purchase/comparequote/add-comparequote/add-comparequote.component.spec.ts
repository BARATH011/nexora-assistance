import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddComparequoteComponent } from './add-comparequote.component';

describe('AddComparequoteComponent', () => {
  let component: AddComparequoteComponent;
  let fixture: ComponentFixture<AddComparequoteComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddComparequoteComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddComparequoteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
