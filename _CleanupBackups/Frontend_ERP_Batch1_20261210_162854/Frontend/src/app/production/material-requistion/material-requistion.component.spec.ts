import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaterialRequistionComponent } from './material-requistion.component';

describe('MaterialRequistionComponent', () => {
  let component: MaterialRequistionComponent;
  let fixture: ComponentFixture<MaterialRequistionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaterialRequistionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MaterialRequistionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
