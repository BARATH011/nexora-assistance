import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddIncoTermsComponent } from './add-inco-terms.component';

describe('AddIncoTermsComponent', () => {
  let component: AddIncoTermsComponent;
  let fixture: ComponentFixture<AddIncoTermsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddIncoTermsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddIncoTermsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
