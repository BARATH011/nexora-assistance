import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddWogComponent } from './add-wog.component';

describe('AddWogComponent', () => {
  let component: AddWogComponent;
  let fixture: ComponentFixture<AddWogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddWogComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddWogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
