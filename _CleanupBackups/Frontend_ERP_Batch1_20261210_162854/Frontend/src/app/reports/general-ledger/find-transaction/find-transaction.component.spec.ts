import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindTransactionComponent } from './find-transaction.component';

describe('FindTransactionComponent', () => {
  let component: FindTransactionComponent;
  let fixture: ComponentFixture<FindTransactionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindTransactionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindTransactionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
