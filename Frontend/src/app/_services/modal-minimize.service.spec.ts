import { TestBed } from '@angular/core/testing';

import { ModalMinimizeService } from './modal-minimize.service';

describe('ModalMinimizeService', () => {
  let service: ModalMinimizeService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ModalMinimizeService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
