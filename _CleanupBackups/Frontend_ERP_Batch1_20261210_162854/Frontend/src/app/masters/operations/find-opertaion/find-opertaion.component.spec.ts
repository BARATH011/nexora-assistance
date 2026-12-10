import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindOpertaionComponent } from './find-opertaion.component';

describe('FindOpertaionComponent', () => {
  let component: FindOpertaionComponent;
  let fixture: ComponentFixture<FindOpertaionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindOpertaionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindOpertaionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
