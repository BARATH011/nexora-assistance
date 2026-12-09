import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewComparequoteComponent } from './view-comparequote.component';

describe('ViewComparequoteComponent', () => {
  let component: ViewComparequoteComponent;
  let fixture: ComponentFixture<ViewComparequoteComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewComparequoteComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewComparequoteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
