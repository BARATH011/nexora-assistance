import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewJobworkMaterialreturnComponent } from './view-jobwork-materialreturn.component';

describe('ViewJobworkMaterialreturnComponent', () => {
  let component: ViewJobworkMaterialreturnComponent;
  let fixture: ComponentFixture<ViewJobworkMaterialreturnComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewJobworkMaterialreturnComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewJobworkMaterialreturnComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
