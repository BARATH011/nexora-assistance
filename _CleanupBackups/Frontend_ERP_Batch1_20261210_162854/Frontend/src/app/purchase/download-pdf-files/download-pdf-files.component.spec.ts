import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DownloadPdfFilesComponent } from './download-pdf-files.component';

describe('DownloadPdfFilesComponent', () => {
  let component: DownloadPdfFilesComponent;
  let fixture: ComponentFixture<DownloadPdfFilesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DownloadPdfFilesComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DownloadPdfFilesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
