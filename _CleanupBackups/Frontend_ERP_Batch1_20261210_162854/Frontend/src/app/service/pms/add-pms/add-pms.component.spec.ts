import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddPmsComponent } from './add-pms.component';

describe('AddPmsComponent', () => {
  let component: AddPmsComponent;
  let fixture: ComponentFixture<AddPmsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddPmsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddPmsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
