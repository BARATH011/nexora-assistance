import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StocksInOutComponent } from './stocks-in-out.component';

describe('StocksInOutComponent', () => {
  let component: StocksInOutComponent;
  let fixture: ComponentFixture<StocksInOutComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StocksInOutComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StocksInOutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
