import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListTermreasonComponent } from './list-termreason.component';

describe('ListTermreasonComponent', () => {
  let component: ListTermreasonComponent;
  let fixture: ComponentFixture<ListTermreasonComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListTermreasonComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ListTermreasonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
