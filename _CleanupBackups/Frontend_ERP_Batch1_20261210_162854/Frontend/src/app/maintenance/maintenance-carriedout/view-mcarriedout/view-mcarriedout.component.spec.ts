import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewMcarriedoutComponent } from './view-mcarriedout.component';

describe('ViewMcarriedoutComponent', () => {
  let component: ViewMcarriedoutComponent;
  let fixture: ComponentFixture<ViewMcarriedoutComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewMcarriedoutComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewMcarriedoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
