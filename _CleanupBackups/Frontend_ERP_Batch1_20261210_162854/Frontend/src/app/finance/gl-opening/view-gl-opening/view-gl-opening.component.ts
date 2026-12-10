import { Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, NgForm, NgModel } from '@angular/forms';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { ActivatedRoute, Router } from '@angular/router';
import { SharedModule } from 'src/app/theme/shared/shared.module';


import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { SalesempComponent } from 'src/app/masters/salesemp/salesemp.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { ModalService } from 'src/app/_services/modal.service';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { ViewjournalComponent } from '../../journal-entry/viewjournal/viewjournal.component';

@Component({
  selector: 'app-view-gl-opening',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './view-gl-opening.component.html',
  styleUrl: './view-gl-opening.component.scss'
})
export class ViewGlOpeningComponent implements OnInit {
  glOpeningForm: FormGroup;
  model: any = {
    opening_balance_account: '',
    opening_balance_offset: '',
    opening_balance_acc_name: '',
    date: '',
    ref1: '',
    ref2: '',
    remarks: 'G/L Accounts Opening Balance',
    items: [{
      due_date: '',
      code: '',
      name: '',
      balance_lc: 0,
      ob_lc: 0,
      remarks: ''
    }]
  };

  searchIconActive: boolean;
  loading = false;
  btnName: any = "Ok";
  @Input() modelType: any = 'Card';
  @Output() selectedGlOpening: EventEmitter<any> = new EventEmitter<any>();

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

  // Dropdown data
  accountList: any[] = [];
  glAccountList: any[] = [];

  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @Input() state: any;
  minDate: string = new Date().toISOString().split('T')[0];
  @Input() document_id: any;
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
        this.title = "View G/L Opening Balance";
        this.editMode = true;
        this.getItemData(this.document_id);
      }
    });
  }

 

  closeModal() {
    this.activeModal.close();
  }

  getItemData(item_id: any) {
    this.apiService.get('gl-opening/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
        }
      );
  }

  back() {
    this.tabService.back('finance/gl-opening', this.tabId);
  }
 
 

  viewJournal(journal_id: any) {
    const modalOptions = {
      keyboard: false,
      size: 'xl'
    };
    const modalRef = this.mService.open(ViewjournalComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = journal_id;

  }
}