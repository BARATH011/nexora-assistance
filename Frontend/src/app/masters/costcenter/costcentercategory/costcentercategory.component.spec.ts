import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CostcentercategoryComponent } from './costcentercategory.component';

describe('CostcentercategoryComponent', () => {
  let component: CostcentercategoryComponent;
  let fixture: ComponentFixture<CostcentercategoryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CostcentercategoryComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CostcentercategoryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
