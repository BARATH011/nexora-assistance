import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SpareRequestComponent } from './spare-request.component';

describe('SpareRequestComponent', () => {
  let component: SpareRequestComponent;
  let fixture: ComponentFixture<SpareRequestComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SpareRequestComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SpareRequestComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
