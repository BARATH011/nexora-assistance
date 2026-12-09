import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FetchqueryComponent } from './fetchquery.component';

describe('FetchqueryComponent', () => {
  let component: FetchqueryComponent;
  let fixture: ComponentFixture<FetchqueryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FetchqueryComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FetchqueryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
