import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddCrmactivityComponent } from './add-crmactivity.component';

describe('AddCrmactivityComponent', () => {
  let component: AddCrmactivityComponent;
  let fixture: ComponentFixture<AddCrmactivityComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddCrmactivityComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddCrmactivityComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
