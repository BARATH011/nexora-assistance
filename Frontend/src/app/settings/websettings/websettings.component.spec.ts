import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WebsettingsComponent } from './websettings.component';

describe('WebsettingsComponent', () => {
  let component: WebsettingsComponent;
  let fixture: ComponentFixture<WebsettingsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WebsettingsComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(WebsettingsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
