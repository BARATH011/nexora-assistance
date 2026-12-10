import {
  ApplicationRef,
  ComponentFactoryResolver,
  EventEmitter,
  Injectable,
  Injector,
  Input,
  Output,
} from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ModalComponent } from '../modal/modal.component';
import { ViewLogsComponent } from '../view-logs/view-logs.component';
import { AlertService } from './alert.service';
import { ApiService } from './api.service';
import { ToastrService } from 'ngx-toastr';
import { TabService } from './tab.service';
import { UomConversionService } from './uom-conversion.service';
import { RoundingService } from './rounding.service';
import { DateValidationService } from './date-validation.service';

@Injectable({
  providedIn: 'root',
})
export class ModalService {
  @Output() errors: Array<string> = [];
  @Input() fileExt: string = 'JPG, GIF, PNG, PDF, DOCX, DOC, XLSX, XLS';
  @Input() maxFiles: number = 5;
  @Input('tabId') tabId!: number;
  @Input() maxSize: number = 5;
  @Output() uploadStatus = new EventEmitter();
  default_tax_code: any;
  openAccountSelectionModal: any;

  constructor(
    private modalService: NgbModal,
    private componentFactoryResolver: ComponentFactoryResolver,
    private appRef: ApplicationRef,
    private injector: Injector,
    private alertService: AlertService,
    private apiService: ApiService,
    private toastr: ToastrService,
    private tabService: TabService,
    private uomService: UomConversionService,
    private roundingService: RoundingService,
    private dateValidationService: DateValidationService,
  ) {
    this.default_tax_code = this.tabService.getDefaultTaxCode();
    this.uomService.initialize();
  }

  showStaticModal(size: any, header: any, content: any) {
    const activeModal = this.modalService.open(content, { size });
    activeModal.componentInstance.title = header;
    activeModal.componentInstance.modalHeader = header;
    activeModal.componentInstance.modalContent = content;
    activeModal.componentInstance.modalType = 'Alert';
    return activeModal;
  }

  alertModal(modelInfo: any, content: any) {
    const activeModal = this.modalService.open(ModalComponent, { backdrop: 'static' });
    activeModal.componentInstance.modelInfo = modelInfo;
    activeModal.componentInstance.modalContent = content;
    activeModal.componentInstance.modalHeader = 'Alert';
    activeModal.componentInstance.modalType = 'Alert';
    return activeModal;
  }

  confirmModal(content: any) {
    const activeModal = this.modalService.open(ModalComponent, { backdrop: 'static' });
    activeModal.componentInstance.modalHeader = 'Confirmation';
    activeModal.componentInstance.modalContent = content;
    activeModal.componentInstance.modalType = 'Confirm';
    return activeModal;
  }

  close() {
    this.modalService.dismissAll();
  }

  openViewLogs(data?: any) {
    const modalRef = this.modalService.open(ViewLogsComponent, { size: 'lg', keyboard: false });
    modalRef.componentInstance.modalRef = modalRef;
    if (data !== undefined) {
      modalRef.componentInstance.data = data;
    }
    return modalRef;
  }
}
