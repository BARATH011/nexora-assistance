import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MenuSortOrderComponent } from './menu-sort-order.component';

describe('MenuSortOrderComponent', () => {
  let component: MenuSortOrderComponent;
  let fixture: ComponentFixture<MenuSortOrderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MenuSortOrderComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MenuSortOrderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
