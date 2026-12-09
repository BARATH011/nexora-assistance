import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NexoraLogoComponent } from './nexora-logo.component';

describe('NexoraLogoComponent', () => {
  let component: NexoraLogoComponent;
  let fixture: ComponentFixture<NexoraLogoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NexoraLogoComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NexoraLogoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
