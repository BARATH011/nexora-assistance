import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddtechnicalComponent } from './addtechnical.component';

describe('AddtechnicalComponent', () => {
  let component: AddtechnicalComponent;
  let fixture: ComponentFixture<AddtechnicalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddtechnicalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddtechnicalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
