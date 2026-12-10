import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindreturnComponent } from './findreturn.component';

describe('FindreturnComponent', () => {
  let component: FindreturnComponent;
  let fixture: ComponentFixture<FindreturnComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindreturnComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindreturnComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
