import { Component, OnInit, OnDestroy, Input, Output, EventEmitter, HostListener, input, Renderer2, ElementRef } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ModalMinimizeService } from 'src/app/_services/modal-minimize.service';
import { Subject, takeUntil } from 'rxjs';
 
@Component({
  selector: 'app-modal',
  templateUrl: './modal.component.html',
   styleUrls: ['./modal.component.scss']
})
export class ModalComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  @Output() submitModalEvent = new EventEmitter<boolean>();
  @Input() content : string;
    public modelInfo:string = "";
  @Input() footer = false;
  @Input() btnName = "";
  @Input() loading = false;
  @Input() hideMaximize = false;
  icondetails = "fa fa-question-circle icon-info";
  headerColor = "bg-info";
   @Input() modalHeader: string = "Alert";
   @Input() modalContent: string = "Alert Content";
   public modalType: string = "Alert";
   typemodal = false;
	@Output() onSubmitForm = new EventEmitter<any>();
  @Output() sizeChanged = new EventEmitter<string>();
  @Input() isMaximized: boolean = false;
    
  @Input() isMinimized: boolean = false;
  @Input() documentModalKey: string = '';

  @Output() onMinimize = new EventEmitter<void>();
  @Output() onRestore = new EventEmitter<void>();
  @Output() onClose = new EventEmitter<void>();
  @Output() modalReady = new EventEmitter<ModalComponent>();
  private modalId: string = 'modal-' + Math.random().toString(36).substr(2, 9);
  private readonly minimizedWidth = 310; // 300px card width + 10px gap

  constructor(
    public activeModal: NgbActiveModal,
    private renderer: Renderer2,
    private elRef: ElementRef,
    private toastr: ToastrService,
    private modalMinimizeService: ModalMinimizeService
  ) { }
 

  ngOnInit()
  {

    this.modalMinimizeService.closeAll$
  .pipe(takeUntil(this.destroy$))
  .subscribe(() => {
    this.closeModal();
  });

    if (this.documentModalKey) {
      this.modalReady.emit(this);
    }

    if(this.modelInfo == "Warning")
    {
      //this.icondetails = "icon-warning";
      this.icondetails = "fa fa-exclamation-circle icon-warning";
      this.headerColor = "bg-warning";
      this.modalHeader = "Warning";
    }
    else if(this.modelInfo == "Info")
    {
      //this.icondetails = "icon-info";
      this.icondetails = "fa fa-question-circle icon-info";
      
      this.headerColor = "bg-info";
      this.modalHeader = "Information";
    }
    else if(this.modelInfo == "Success")
    {
      this.icondetails = "icon-success";
      this.headerColor = "bg-success";
      this.modalHeader = "Success";
    }
    else if(this.modelInfo == "Error")
    {
      this.icondetails = "icon-error";
      this.headerColor = "bg-danger";
      this.modalHeader = "Error";
    }

    if(this.modalType == 'Comfirm')
    {
      this.typemodal = true;
       //this.icondetails = "icon-info";
        this.icondetails = "fa fa-question-circle icon-info";
      this.headerColor = "bg-info";
      this.modalHeader = "Confirmation";
    }
  }
  // closeModal() {
  //   this.activeModal.close();
  // }
  // ngOnDestroy(): void {
  //   this.modalMinimizeService.unregister(this.modalId);
  // }

  ngOnDestroy(): void {
  this.destroy$.next();
  this.destroy$.complete();
  this.modalMinimizeService.release(this.modalId);
}

  onFormSubmit()
  {


    //  this.activeModal.close();
      this.onSubmitForm.emit();
  }

  toggleSize() {
    this.isMaximized = !this.isMaximized;
    this.sizeChanged.emit(this.isMaximized ? 'maximized' : 'minimized');
  }

  toggleMaximize(): void {
  const modalDialog = this.elRef.nativeElement.closest('.modal');
  const modalContent = this.elRef.nativeElement.closest('.modal-content');
  const modalBorder = this.elRef.nativeElement.querySelector('.modal-border');
  const backdrop = this.getModalBackdrop();

  if (this.isMinimized) {
    this.modalMinimizeService.unregister(this.modalId);
    this.isMinimized = false;

    if (modalBorder) {
      this.renderer.removeStyle(modalBorder, 'left');
    }

    if (modalDialog) {
      this.renderer.removeStyle(modalDialog, 'pointer-events');
      this.renderer.removeStyle(modalDialog, 'background');
    }

    if (modalContent) {
      this.renderer.removeStyle(modalContent, 'border');
      this.renderer.removeStyle(modalContent, 'box-shadow');
      this.renderer.removeStyle(modalContent, 'background');
    }

    if (backdrop) {
      this.renderer.removeStyle(backdrop, 'display');
    }
    // Ensure restored/maximized modal stays on top
    this.bringModalToFront(modalDialog, backdrop);
    this.disableBodyScroll();
  }

  this.isMaximized = !this.isMaximized;
}

  // toggleMinimize(): void {
  //   this.isMinimized = !this.isMinimized;
  // }


  private getModalBackdrop(): HTMLElement | null {
  const modalDialog = this.elRef.nativeElement.closest('.modal');
  if (!modalDialog) {
    return null;
  }
  const backdrop = modalDialog.previousElementSibling;
  if (backdrop && backdrop.classList.contains('modal-backdrop')) {
    return backdrop as HTMLElement;
  }
  return null;
}


  private bringModalToFront(
    modalDialog: HTMLElement | null,
    backdrop: HTMLElement | null
  ): void {
    if (!modalDialog) {
      return;
    }

    // Find the highest current modal/backdrop z-index
    const modalElements = Array.from(
      document.querySelectorAll<HTMLElement>(
        '.modal, .modal-backdrop'
      )
    );

    const highestZIndex = modalElements.reduce((highest, element) => {
      const zIndex = Number.parseInt(
        window.getComputedStyle(element).zIndex,
        10
      );

      return Number.isFinite(zIndex)
        ? Math.max(highest, zIndex)
        : highest;
    }, 1050);

    // Place the restored backdrop below its modal
    if (backdrop) {
      this.renderer.setStyle(
        backdrop,
        'z-index',
        String(highestZIndex + 1)
      );
    }

    // Bring the selected modal to the front
    this.renderer.setStyle(
      modalDialog,
      'z-index',
      String(highestZIndex + 2)
    );
  }

  private enableBodyScroll(): void {
    this.renderer.removeClass(document.body, 'modal-open');
    this.renderer.setStyle(document.body, 'overflow', 'auto');
    this.renderer.removeStyle(document.body, 'padding-right');
  }

  private disableBodyScroll(): void {
    this.renderer.addClass(document.body, 'modal-open');
    this.renderer.removeStyle(document.body, 'overflow');
  }

  toggleMinimize(): void {
    const modalDialog = this.elRef.nativeElement.closest('.modal');
    const modalContent = this.elRef.nativeElement.closest('.modal-content');
    const modalBorder = this.elRef.nativeElement.querySelector('.modal-border');
    const backdrop = this.getModalBackdrop();

    if (!this.isMinimized) {
      if (!this.modalMinimizeService.canMinimize()) {
        this.toastr.warning(
          'You can only minimize up to 5 windows at a time. Please restore or close one first.',
          'Limit Reached'
        );
        return;
      }

      this.isMinimized = true;
      this.isMaximized = false;

      const position = this.modalMinimizeService.register(this.modalId);
      const leftOffset = 10 + (position * this.minimizedWidth);

      if (modalBorder) {
        this.renderer.setStyle(modalBorder, 'left', leftOffset + 'px');
      }

      if (modalDialog) {
        this.renderer.setStyle(modalDialog, 'pointer-events', 'none');
        this.renderer.setStyle(modalDialog, 'background', 'transparent');
        this.renderer.setStyle(modalDialog, 'z-index', '1040');
      }

      if (modalContent) {
        this.renderer.setStyle(modalContent, 'border', 'none');
        this.renderer.setStyle(modalContent, 'box-shadow', 'none');
        this.renderer.setStyle(modalContent, 'background', 'transparent');
      }

      if (backdrop) {
        this.renderer.setStyle(backdrop, 'display', 'none');
      }
      this.enableBodyScroll();
      this.onMinimize.emit();
    } else {
      this.isMinimized = false;
      this.isMaximized = false;

      this.modalMinimizeService.unregister(this.modalId);

      if (modalBorder) {
        this.renderer.removeStyle(modalBorder, 'left');
      }

      if (modalDialog) {
        this.renderer.removeStyle(modalDialog, 'pointer-events');
        this.renderer.removeStyle(modalDialog, 'background');
      }

      if (modalContent) {
        this.renderer.removeStyle(modalContent, 'border');
        this.renderer.removeStyle(modalContent, 'box-shadow');
        this.renderer.removeStyle(modalContent, 'background');
      }


if (backdrop) {
  this.renderer.removeStyle(backdrop, 'display');
}

this.bringModalToFront(modalDialog, backdrop);

this.disableBodyScroll();
this.onRestore.emit();

    }
  }  
  
  restoreFromExternal(): void {
    if (this.isMinimized) {
      this.toggleMinimize();
    }
  }

  closeModal() {
    const modalDialog = this.elRef.nativeElement.closest('.modal');
    const modalContent = this.elRef.nativeElement.closest('.modal-content');
    const modalBorder = this.elRef.nativeElement.querySelector('.modal-border');
    const backdrop = this.getModalBackdrop();

    if (modalBorder) {
      this.renderer.removeStyle(modalBorder, 'left');
    }

    if (modalDialog) {
      this.renderer.removeStyle(modalDialog, 'pointer-events');
      this.renderer.removeStyle(modalDialog, 'background');
    }

    if (modalContent) {
      this.renderer.removeStyle(modalContent, 'border');
      this.renderer.removeStyle(modalContent, 'box-shadow');
      this.renderer.removeStyle(modalContent, 'background');
    }

    if (backdrop) {
      this.renderer.setStyle(backdrop, 'display', 'none');
    }

    // this.modalMinimizeService.unregister(this.modalId);
    this.modalMinimizeService.release(this.modalId);
    this.isMinimized = false;
    this.isMaximized = false;
    this.activeModal.close();
  }  
  
  close(): void {
    if (!this.isMinimized) {
      // Logic to close the modal (emit an event or set a flag to hide the modal)
      console.log('Modal closed');
    }
  }
}
