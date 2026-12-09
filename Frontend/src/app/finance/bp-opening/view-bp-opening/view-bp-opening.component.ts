import { Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, NgForm } from '@angular/forms';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { ActivatedRoute, Router } from '@angular/router';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ModalService } from 'src/app/_services/modal.service';
import { ViewjournalComponent } from '../../journal-entry/viewjournal/viewjournal.component';

@Component({
  selector: 'app-view-bp-opening',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './view-bp-opening.component.html',
  styleUrl: './view-bp-opening.component.scss'
})
export class ViewBpOpeningComponent implements OnInit {

  model: any = {
    document_no: '',
    document_date: '',
    posting_date: '',
    bp_type: '',
    opening_balance_account: '',
    opening_balance_acc_name: '',
    ref_no1: '',
    ref_no2: '',
    remarks: '',
    items: []
  };
sales_emp_list: any[] = [];
company_list: any[] = [];
  searchIconActive: boolean;
  loading = false;
  btnName: any = "Ok";
  @Input() modelType: any = 'Model';
  @Output() selectedBpOpening: EventEmitter<any> = new EventEmitter<any>();
  @Input() document_id: any;

  editMode: boolean;
  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back()
  };
  iconButtonConfig = [
    {
      name: 'Back',
      onclickevent: () => this.back()
    }
  ];
  id: string;
  formChanged: boolean;
  current_date = new Date();
  @ViewChild('f') ngForm: NgForm;

  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @Input() state: any;

  constructor(
    private fb: FormBuilder,
    private mService: NgbModal,
    private apiService: ApiService,
    private modalService: ModalService,
    public activeModal: NgbActiveModal,
    private toastr: ToastrService,
    private router: Router,
    private route: ActivatedRoute,
    private tabService: TabService,
    private alertService: AlertService,
  ) { }

  ngOnInit() {
    this.route.params.subscribe(params => {
      if (Object.keys(params).length === 0) {
        this.id = '';
      } else {
        this.id = params['id'] || '';
      }
      this.formChanged = false;

      if (this.document_id && this.document_id !== "") {
        this.title = "View BP Opening Balance";
        this.editMode = true;
        this.getItemData(this.document_id);
      }
    });
  }

  closeModal() {
    this.activeModal.close();
  }


getSalesEmployeeName(empId: number): string {
    if (!empId) return '';
    const employee = this.sales_emp_list.find(emp => emp.id === empId);
    return employee ? employee.name : '';
}

getBranchName(branchId: number): string {
    if (!branchId) return '';
    const branch = this.company_list.find(b => b.id === branchId);
    return branch ? branch.name : '';
}


getItemData(item_id: any) {
    this.loading = true;
    
    // First load dropdown data if not already loaded
    if (this.sales_emp_list.length === 0) {
        this.getDropdownData();
    }
    
    this.apiService.get('bp-opening/' + item_id)
        .subscribe(
            (data: any) => {
                this.model = data.data;
                this.loading = false;
            },
            (error) => {
                console.error('Error loading BP opening:', error);
                this.toastr.error('Error loading data', 'Error');
                this.loading = false;
            }
        );
}

// Add this method to fetch dropdown data
getDropdownData() {
    this.apiService.get('common/getDropdownData')
        .subscribe(data => {
            var dataList = data.data;
            this.sales_emp_list = dataList?.sales_emp_list || [];
            this.company_list = dataList?.branchshowroom_list || [];
        });
}
  back() {
    this.tabService.back('finance/bp-opening', this.tabId);
  }

  viewJournal(journal_id: any) {
    const modalOptions = {
      keyboard: false,
      size: 'xl'
    };
    const modalRef = this.mService.open(ViewjournalComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = journal_id;

    if (this.model.items && this.model.items.length > 0) {
    const bpCodes = this.model.items.map(item => item.bp_code).join(', ');
    const bpNames = this.model.items.map(item => item.bp_name).join(', ');
    
    modalRef.componentInstance.bp_code = bpCodes;
    modalRef.componentInstance.bp_name = bpNames;
  }
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';
    return date.toISOString().split('T')[0];
  }
}