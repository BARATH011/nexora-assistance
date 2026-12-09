import { TestBed } from '@angular/core/testing';

import { CopyToService } from './copy-to.service';

describe('CopyToService', () => {
  let service: CopyToService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CopyToService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
