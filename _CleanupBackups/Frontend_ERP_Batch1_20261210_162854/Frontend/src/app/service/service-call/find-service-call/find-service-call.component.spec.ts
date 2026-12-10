import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindServiceCallComponent } from './find-service-call.component';

describe('FindServiceCallComponent', () => {
  let component: FindServiceCallComponent;
  let fixture: ComponentFixture<FindServiceCallComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindServiceCallComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindServiceCallComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
