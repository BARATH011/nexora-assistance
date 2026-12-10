import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddMplanComponent } from './add-mplan.component';

describe('AddMplanComponent', () => {
  let component: AddMplanComponent;
  let fixture: ComponentFixture<AddMplanComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddMplanComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddMplanComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
