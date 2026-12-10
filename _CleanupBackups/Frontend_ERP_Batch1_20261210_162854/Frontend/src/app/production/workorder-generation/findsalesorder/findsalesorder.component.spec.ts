import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindsalesorderComponent } from './findsalesorder.component';

describe('FindsalesorderComponent', () => {
  let component: FindsalesorderComponent;
  let fixture: ComponentFixture<FindsalesorderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindsalesorderComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindsalesorderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
