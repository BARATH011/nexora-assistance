import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindqueryComponent } from './findquery.component';

describe('FindqueryComponent', () => {
  let component: FindqueryComponent;
  let fixture: ComponentFixture<FindqueryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindqueryComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindqueryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
