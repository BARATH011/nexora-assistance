import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddHeadsComponent } from './add-heads.component';

describe('AddHeadsComponent', () => {
  let component: AddHeadsComponent;
  let fixture: ComponentFixture<AddHeadsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddHeadsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddHeadsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
