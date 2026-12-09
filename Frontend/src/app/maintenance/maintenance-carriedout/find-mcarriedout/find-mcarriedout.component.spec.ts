import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindMcarriedoutComponent } from './find-mcarriedout.component';

describe('FindMcarriedoutComponent', () => {
  let component: FindMcarriedoutComponent;
  let fixture: ComponentFixture<FindMcarriedoutComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindMcarriedoutComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindMcarriedoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
