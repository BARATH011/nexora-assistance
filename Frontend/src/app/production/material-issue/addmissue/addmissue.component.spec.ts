import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddmissueComponent } from './addmissue.component';

describe('AddmissueComponent', () => {
  let component: AddmissueComponent;
  let fixture: ComponentFixture<AddmissueComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddmissueComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddmissueComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
