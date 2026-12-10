import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewSpareItemsComponent } from './view-spare-items.component';

describe('ViewSpareItemsComponent', () => {
  let component: ViewSpareItemsComponent;
  let fixture: ComponentFixture<ViewSpareItemsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewSpareItemsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewSpareItemsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
