import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JobworkMaterialreceiptComponent } from './jobwork-materialreceipt.component';

describe('JobworkMaterialreceiptComponent', () => {
  let component: JobworkMaterialreceiptComponent;
  let fixture: ComponentFixture<JobworkMaterialreceiptComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JobworkMaterialreceiptComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(JobworkMaterialreceiptComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
