import { ChangeDetectorRef, Component, Input, NgZone, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { LocationComponent } from '../../location/location.component';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { PeriodIndicatorComponent } from '../../period-indicator/period-indicator.component';

@Component({
  selector: 'app-add-docnumber',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-docnumber.component.html',
  styleUrl: './add-docnumber.component.scss'
})
export class AddDocnumberComponent {

  model: any = {
    id: '',
    document_id: '',
    document_name: '',
    
    default_series: 'Auto',
    first_no: '',
    last_no: '',
    prefix: '',
    suffix: '',
    remarks: '',
    group_id: '',
    period_indicator_id: '',
    is_cancellation: '',
    is_lock: '',
    is_digital_series: '',
    seperator: "/",
  }
  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;
  @Input() title: any = "Series - Setup";
  @Input() itemId: any = '';
  btnName: any = "Update";
  @ViewChild('f') ngForm: NgForm;
  editMode: boolean = false;
  groups_list: any = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  period_indicator_list: any;
  serial_document_list: any;
  partner_type_list: any = [
    { id: 'Customer', name: 'Customer' },
    { id: 'Supplier', name: 'Supplier' },
    //{ id: 'Vendor', name: 'Vendor' }
  ];
  item_groups_list:any=[];
  company_list:any=[];
  branch_list:any=[];
  sampe: any[];
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private mService: NgbModal,
    private masterService: MasterdataService,
    private warehouseService: WarehouseService,
  ) { }

  ngOnInit() {
    console.log("branchId:", this.itemId);
    if (this.itemId == "") {
      //  this.title = "Add Item";
      this.btnName = "Save";
    }
    else {
      // this.title = "Edit Item";
      this.btnName = "Update";
      this.editMode = true;
      this.getItemData(this.itemId);
    }
    this.getDropdownData();
    this.warehouseService.getLocationList().subscribe(dataList => {
      this.period_indicator_list = dataList;
    });
    let current_date =  new Date();
    this.model.year =current_date.getFullYear();
  }

  changeSampleFormat() {
    this.sampe = [];
    this.sampe.push(this.model.prefix);
    if (this.model.is_year) {
      this.sampe.push(this.model.year);
    }
    let no_of_char = parseInt(this.model.no_of_character);
    let nextNumber = this.model.first_no;
    if (no_of_char) {
    //  this.sampe.push(this.model.no_of_character);
    //this.model.first_no = "";
    let lastNumber = this.model.first_no;
    nextNumber = lastNumber.toString().padStart(no_of_char, '0');
     
    //this.model.first_no = nextNumber;
    }
    this.sampe.push(nextNumber);
    if (this.model.suffix) {
      this.sampe.push(this.model.suffix);
    }

    this.model.sample_format = this.sampe.join(this.model.seperator);
  }
  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.period_indicator_list = dataList?.period_indicator_list;
          this.serial_document_list = dataList?.serial_document_list;
          this.item_groups_list = dataList?.item_groups_list;
          this.branch_list = dataList?.branch_list;
          this.company_list = dataList?.company_list;
        });
  }

  getItemData(item_id) {
    this.apiService.get('documentnumbering/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          //this.model.selected_whse = [];
        }
      );
  }

  addInput(item) {

  }

  onInputChange(event: any, index: number, field: string) {
    if (field == "is_cancellation" || field == "is_lock" || field == "is_digital_series") {
      //this.model.items.forEach(i => i.approved_quote = false);
      let val = event.target.checked;
      this.model[field] = val;
      console.log('rfq:', val);
    }
    else {
      let val = event.target.value
      this.model[field] = val;


    }
  }

  send() { this.ngForm.onSubmit(undefined); }
  saveFormsubmit(f: NgForm) {

    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = dataModel.id;


    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    }
    else {

      this.updateItem(dataModel);
    }


  }

  saveItem(model: any) {

    this.apiService.post('documentnumbering/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDocNumDataList(data.data);
            //this.back();
            this.modalService.close();
            // this.activeModal.close();
          }
          else {
            this.toastr.success(data.message, 'Error');
          }
        });

  }

  isPrefixOptional(): boolean {
  return this.model.document_id == 51 || this.model.document_id == 52;
}

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('documentnumbering/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDocNumDataList(data.data);
            // this.back();
            this.modalService.close();
            // this.activeModal.close();
          } else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }

  back() {
    this.router.navigateByUrl('purchase/comparequotation');
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "period_indicator") {
      const modalRef = this.mService.open(PeriodIndicatorComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;

    }
  }

  preventE(event: any): void {
    if (event.inputType === 'insertText' && event.data.toLowerCase() === 'e') {
      event.target.value = event.target.value.slice(0, -1); // Remove the last character if 'e' is entered
      event.preventDefault();
    }
  }
}
