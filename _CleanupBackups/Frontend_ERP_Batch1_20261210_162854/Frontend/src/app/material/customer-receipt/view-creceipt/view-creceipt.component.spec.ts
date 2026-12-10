import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewCreceiptComponent } from './view-creceipt.component';

describe('ViewCreceiptComponent', () => {
  let component: ViewCreceiptComponent;
  let fixture: ComponentFixture<ViewCreceiptComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewCreceiptComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewCreceiptComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
