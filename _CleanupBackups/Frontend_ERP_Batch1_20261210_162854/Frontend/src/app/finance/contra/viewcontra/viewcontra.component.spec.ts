import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewcontraComponent } from './viewcontra.component';

describe('ViewcontraComponent', () => {
  let component: ViewcontraComponent;
  let fixture: ComponentFixture<ViewcontraComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewcontraComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewcontraComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
