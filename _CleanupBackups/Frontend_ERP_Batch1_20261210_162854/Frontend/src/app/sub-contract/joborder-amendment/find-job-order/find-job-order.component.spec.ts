import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindJobOrderComponent } from './find-job-order.component';

describe('FindJobOrderComponent', () => {
  let component: FindJobOrderComponent;
  let fixture: ComponentFixture<FindJobOrderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindJobOrderComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindJobOrderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
