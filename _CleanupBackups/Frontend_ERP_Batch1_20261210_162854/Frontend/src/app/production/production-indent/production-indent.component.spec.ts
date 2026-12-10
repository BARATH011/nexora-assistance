import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProductionIndentComponent } from './production-indent.component';

describe('ProductionIndentComponent', () => {
  let component: ProductionIndentComponent;
  let fixture: ComponentFixture<ProductionIndentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductionIndentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProductionIndentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
