import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddCreceiptComponent } from './add-creceipt.component';

describe('AddCreceiptComponent', () => {
  let component: AddCreceiptComponent;
  let fixture: ComponentFixture<AddCreceiptComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddCreceiptComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddCreceiptComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
