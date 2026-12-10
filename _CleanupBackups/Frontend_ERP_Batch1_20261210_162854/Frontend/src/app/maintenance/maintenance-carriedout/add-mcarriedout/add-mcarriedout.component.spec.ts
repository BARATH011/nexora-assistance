import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddMcarriedoutComponent } from './add-mcarriedout.component';

describe('AddMcarriedoutComponent', () => {
  let component: AddMcarriedoutComponent;
  let fixture: ComponentFixture<AddMcarriedoutComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddMcarriedoutComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddMcarriedoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
