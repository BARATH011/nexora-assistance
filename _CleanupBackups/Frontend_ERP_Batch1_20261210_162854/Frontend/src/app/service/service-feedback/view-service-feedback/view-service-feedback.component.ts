import { Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { DecimalPipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { Subscription } from 'rxjs';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { UsersService } from 'src/app/_services/users.service';
import { TabService } from 'src/app/_services/tab.service';
import { LoadingService } from 'src/app/_services/loading.service';

@Component({
  selector: 'app-view-service-feedback',
  templateUrl: './view-service-feedback.component.html',
  styleUrls: ['./view-service-feedback.component.scss'],
  providers: [DecimalPipe]
})
export class ViewServiceFeedbackComponent {
  // ==================== VIEW CHILDREN ====================
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  @ViewChild('f') ngForm: NgForm;

  // ==================== INPUT PROPERTIES ====================
  @Input() document_id: any = '';
  @Input('tabId') tabId!: number;

  // ==================== BUTTON CONFIGURATION ====================
  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back()
  };

  iconButtonConfig = [
    { name: 'Print', onclickevent: () => this.printRecord() },
    { name: 'Excel', onclickevent: () => this.excelRecord() },
    { name: 'PDF', onclickevent: () => this.viewReport() },
    { name: 'Find', onclickevent: () => this.findRecord() },
    { name: 'Add New', onclickevent: () => this.addNewRecord() },
    { name: 'First Record', onclickevent: () => this.firstRecord() },
    { name: 'Previous Record', onclickevent: () => this.previousRecord() },
    { name: 'Next Record', onclickevent: () => this.nextRecord() },
    { name: 'Last Record', onclickevent: () => this.lastRecord() },
    { name: 'Duplicate', onclickevent: () => this.duplicateRecord() },
    { name: 'Back', onclickevent: () => this.back() }
  ];

  // ==================== COMPONENT STATE ====================
  title: any = "View Service Feedback";
  model: any = {
    status: '',
    owner: { last_name: '', first_name: '' }
  };
  
  loading = false;
  isReadOnly: boolean = true;
  print_flg: boolean;
  searchIconActive: boolean;
  btnName: any = "View Download PDF";
  current_date = new Date();
  
  private subscription: Subscription;

  // ==================== DATA LISTS ====================
  fileUrl = DattaConfig.fileUrl;
  types = "service_feedback";
  branch_list: any = [];
  
  feedback_rating_list = ['Excellent', 'Good', 'Average', 'Poor'];

  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;

  // ==================== CONSTRUCTOR ====================
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private mService: NgbModal,
    private decimalPipe: DecimalPipe,
    private contextMenuService: ContextmenuService,
    public activeModal: NgbActiveModal,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private userService: UsersService,
    private loadingService: LoadingService
  ) {}

  // ==================== LIFECYCLE HOOKS ====================
  ngOnInit() {
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        console.log('Received model data in parent:', this.model);
      }
    });

    this.getDropdownData();

    if (this.document_id) {
      this.title = "View Service Feedback";
      this.btnName = "View Download PDF";
      this.getItemData(this.document_id);
    }
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  // ==================== DATA FETCHING METHODS ====================
  getDropdownData() {
    this.apiService.get('common/getDropdownData').subscribe(data => {
      var dataList = data.data;
      this.branch_list = dataList?.userbranch_list || [];
    });
  }

  getItemData(item_id: any) {
    this.loadingService.show();
    this.apiService.get('service-feedback/' + item_id).subscribe({
      next: (data) => {
        this.model = data.data;
        this.initializeContextMenus();
        this.loadingService.hide();
      },
      error: (error) => {
        console.error('Error fetching service feedback:', error);
        this.loadingService.hide();
      }
    });
  }

  // ==================== HELPER METHODS ====================
  getBranchName(branch_id: any): string {
    if (!branch_id) return '-';
    const branch = this.branch_list.find((b: any) => b.id == branch_id);
    return branch ? branch.name : branch_id;
  }

  formatNumber(value: any): string {
    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(2);
    }
    return '0.00';
  }

  // Calculate average rating
  getAverageRating(): string {
    const ratings = [
      this.model.overall_satisfaction,
      this.model.engineer_behaviour,
      this.model.technical_knowledge,
      this.model.timeliness
    ].filter(rating => rating && rating !== '');
    
    if (ratings.length === 0) return 'N/A';
    
    // Convert ratings to numeric values for average
    const ratingValues: { [key: string]: number } = {
      'Excellent': 5,
      'Good': 4,
      'Average': 3,
      'Poor': 2
    };
    
    const sum = ratings.reduce((acc, rating) => {
      return acc + (ratingValues[rating] || 0);
    }, 0);
    
    const avg = sum / ratings.length;
    
    // Convert back to rating label
    if (avg >= 4.5) return 'Excellent';
    if (avg >= 3.5) return 'Good';
    if (avg >= 2.5) return 'Average';
    return 'Poor';
  }

  // ==================== CONTEXT MENU METHODS ====================
  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('service_feedback', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('service_feedback', this.model);
  }

  onRightClick(event: MouseEvent, item: any): void {
    event.preventDefault();
    if (this.contextMenuOptions) {
      this.contextMenu.show(event, item, this.contextMenuOptions);
    }
  }

  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    if (this.contextMainMenuOptions) {
      this.contextMenu.show(event, '', this.contextMainMenuOptions);
    }
  }

  onOptionSelected(data: any): void {
    const option = data.option;

    switch (option.action) {
      case 'cancel':
        this.modalService.cancelEntryWithReason(this, "service-feedback", this.model.id, () => { this.getItemData(this.model.id); });
        break;
      case 'close':
        this.modalService.closeEntry(this, "service-feedback", this.model.id, () => {});
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("service_feedback", this.model.id, "service");
        break;
    }
  }

  // ==================== ICON BUTTON METHODS ====================
  findRecord() {
    this.title = "View Service Feedback";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'service-feedback');
  }

  addNewRecord() {
    this.title = "Add Service Feedback";
    this.iconButtonService.addNewRecord('service-feedback');
  }

  previousRecord() {
    this.title = "View Service Feedback";
    this.iconButtonService.previousRecord(this.model.id, 'service-feedback');
  }

  nextRecord() {
    this.title = "View Service Feedback";
    this.iconButtonService.nextRecord(this.model.id, 'service-feedback');
  }

  firstRecord() {
    this.title = "View Service Feedback";
    this.iconButtonService.firstRecord('service-feedback');
  }

  async lastRecord() {
    this.title = "View Service Feedback";
    await this.iconButtonService.lastRecord(this.model.id, 'service-feedback');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'service-feedback');
  }

  async duplicateRecord() {
    this.title = "Add Service Feedback";
    await this.iconButtonService.duplicateRecord('service-feedback', this.model);
  }

  excelRecord() {
    // Implement if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'service_feedback');
  }

  // ==================== NAVIGATION METHODS ====================
  back() {
    this.tabService.back('service/service-feedback', this.tabId);
    this.closeModal();
  }

  closeModal() {
    this.activeModal.close();
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'service-feedback');
  }
}