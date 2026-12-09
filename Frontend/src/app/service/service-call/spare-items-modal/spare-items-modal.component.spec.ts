import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SpareItemsModalComponent } from './spare-items-modal.component';

describe('SpareItemsModalComponent', () => {
  let component: SpareItemsModalComponent;
  let fixture: ComponentFixture<SpareItemsModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SpareItemsModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SpareItemsModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
