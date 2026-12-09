import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SelectSourceItemsComponent } from './select-source-items.component';

describe('SelectSourceItemsComponent', () => {
  let component: SelectSourceItemsComponent;
  let fixture: ComponentFixture<SelectSourceItemsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SelectSourceItemsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SelectSourceItemsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
