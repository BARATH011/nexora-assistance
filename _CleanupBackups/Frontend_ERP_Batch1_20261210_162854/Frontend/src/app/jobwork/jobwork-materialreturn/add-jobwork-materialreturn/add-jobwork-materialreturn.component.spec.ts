import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddJobworkMaterialreturnComponent } from './add-jobwork-materialreturn.component';

describe('AddJobworkMaterialreturnComponent', () => {
  let component: AddJobworkMaterialreturnComponent;
  let fixture: ComponentFixture<AddJobworkMaterialreturnComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddJobworkMaterialreturnComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddJobworkMaterialreturnComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
