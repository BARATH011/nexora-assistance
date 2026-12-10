import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddSpareRequestComponent } from './add-spare-request.component';

describe('AddSpareRequestComponent', () => {
  let component: AddSpareRequestComponent;
  let fixture: ComponentFixture<AddSpareRequestComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddSpareRequestComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddSpareRequestComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
