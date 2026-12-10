import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindServiceContractComponent } from './find-service-contract.component';

describe('FindServiceContractComponent', () => {
  let component: FindServiceContractComponent;
  let fixture: ComponentFixture<FindServiceContractComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindServiceContractComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindServiceContractComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
