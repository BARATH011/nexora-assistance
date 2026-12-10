import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindBomitemsComponent } from './find-bomitems.component';

describe('FindBomitemsComponent', () => {
  let component: FindBomitemsComponent;
  let fixture: ComponentFixture<FindBomitemsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindBomitemsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindBomitemsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
