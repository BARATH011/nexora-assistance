import { TestBed } from '@angular/core/testing';

import { ModalContentService } from './modal-content.service';

describe('ModalContentService', () => {
  let service: ModalContentService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ModalContentService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
