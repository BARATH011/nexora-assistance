import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddWoComponent } from './add-wo.component';

describe('AddWoComponent', () => {
  let component: AddWoComponent;
  let fixture: ComponentFixture<AddWoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddWoComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddWoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
