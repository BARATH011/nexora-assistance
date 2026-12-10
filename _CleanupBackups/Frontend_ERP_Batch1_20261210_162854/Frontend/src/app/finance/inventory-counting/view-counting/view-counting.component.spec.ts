import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewCountingComponent } from './view-counting.component';

describe('ViewCountingComponent', () => {
  let component: ViewCountingComponent;
  let fixture: ComponentFixture<ViewCountingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewCountingComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewCountingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
