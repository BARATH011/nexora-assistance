import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindPayelmComponent } from './find-payelm.component';

describe('FindPayelmComponent', () => {
  let component: FindPayelmComponent;
  let fixture: ComponentFixture<FindPayelmComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindPayelmComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindPayelmComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
