import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FetchcolumnComponent } from './fetchcolumn.component';

describe('FetchcolumnComponent', () => {
  let component: FetchcolumnComponent;
  let fixture: ComponentFixture<FetchcolumnComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FetchcolumnComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FetchcolumnComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
