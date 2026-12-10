import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindstageComponent } from './findstage.component';

describe('FindstageComponent', () => {
  let component: FindstageComponent;
  let fixture: ComponentFixture<FindstageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindstageComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindstageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
