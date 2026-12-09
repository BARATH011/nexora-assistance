import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewServiceContractComponent } from './view-service-contract.component';

describe('ViewServiceContractComponent', () => {
  let component: ViewServiceContractComponent;
  let fixture: ComponentFixture<ViewServiceContractComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewServiceContractComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewServiceContractComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
