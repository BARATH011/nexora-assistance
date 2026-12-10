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
import { FindwhseComponent } from 'src/app/masters/warehouses/findwhse/findwhse.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { UomConversionService } from 'src/app/_services/uom-conversion.service';
import { v4 as uuidv4 } from 'uuid';
import { ViewjournalComponent } from '../../journal-entry/viewjournal/viewjournal.component';
@Component({
  selector: 'app-view-customer-opening',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './view-customer-opening.component.html',
  styleUrl: './view-customer-opening.component.scss'
})
export class ViewCustomerOpeningComponent implements OnInit {

  stockOpeningForm: FormGroup;
  model: any = {
    posting_date: '',
    document_date: '',
    document_no: '',
    ref_no: '',
    price_source: 'Item Cost',
    remarks: '',
    journal_remark: '',
    items: [{
      item_no: '',
      item_description: '',
      warehouse: '',
      opening_balance: 0,
      unit_price: 0,
      total: 0,
      account: ''
    }]
  };

  searchIconActive: boolean;
  loading = false;
  btnName: any = "Ok";
  @Input() modelType: any = 'Model';
  @Output() selectedStockOpening: EventEmitter<any> = new EventEmitter<any>();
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

  // Dropdown data
  priceSources = ['Item Cost', 'Last Purchase Price', 'Standard Price', 'Moving Average'];
  warehouseList: any[] = [];
  itemList: any[] = [];
  accountList: any[] = [];

  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @Input() state: any;
  minDate: string = new Date().toISOString().split('T')[0];

  constructor(
    private fb: FormBuilder,
    private mService: NgbModal,
    private apiService: ApiService,
    private modalService: ModalService,
    public activeModal: NgbActiveModal,
    private toastr: ToastrService,
    private router: Router,
    private uomService: UomConversionService,
    private route: ActivatedRoute,
    private tabService: TabService,
    private alertService: AlertService,
  ) {

  }

  ngOnInit() {
    this.route.params.subscribe(params => {
      if (Object.keys(params).length === 0) {
        this.id = '';
      } else {
        this.id = params['id'] || '';
      }
      this.formChanged = false;
      // this.getDropdownData();

      if (this.document_id == "") {
        this.btnName = "Save";
        // this.getNextDocumentNo();
        // let posting_date = this.current_date.toISOString().slice(0, 10);
        // this.model.posting_date = posting_date;
        // this.model.document_date = posting_date;
      } else {
        this.title = "View Customer Opening Balance";
        this.editMode = true;
        this.btnName = "Update";
        this.getItemData(this.document_id);
      }
    });
  }

  closeModal() {
    this.activeModal.close();
  }

  getItemData(item_id: any) {
    this.apiService.get('customer-opening/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
        }
      );
  }

  back() {
    this.tabService.back('inventory/stock-opening', this.tabId);
  }


  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          var dataList = data.data;
          this.warehouseList = dataList?.warehouse_list || [];
          this.itemList = dataList?.item_list || [];
          this.accountList = dataList?.account_list || [];
        });
  }


  viewJournal(journal_id: any) {
    const modalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'xl'
    };
    const modalRef = this.mService.open(ViewjournalComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = journal_id;
  }

}