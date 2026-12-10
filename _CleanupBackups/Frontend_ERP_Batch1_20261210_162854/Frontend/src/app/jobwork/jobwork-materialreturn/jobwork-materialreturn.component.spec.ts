import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JobworkMaterialreturnComponent } from './jobwork-materialreturn.component';

describe('JobworkMaterialreturnComponent', () => {
  let component: JobworkMaterialreturnComponent;
  let fixture: ComponentFixture<JobworkMaterialreturnComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JobworkMaterialreturnComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(JobworkMaterialreturnComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
