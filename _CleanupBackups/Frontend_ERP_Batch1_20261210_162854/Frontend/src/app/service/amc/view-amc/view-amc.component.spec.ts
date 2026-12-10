import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewAmcComponent } from './view-amc.component';

describe('ViewAmcComponent', () => {
  let component: ViewAmcComponent;
  let fixture: ComponentFixture<ViewAmcComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewAmcComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewAmcComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
