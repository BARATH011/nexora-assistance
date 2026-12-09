import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewindentComponent } from './viewindent.component';

describe('ViewindentComponent', () => {
  let component: ViewindentComponent;
  let fixture: ComponentFixture<ViewindentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewindentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewindentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
