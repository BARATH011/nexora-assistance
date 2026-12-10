import { ChangeDetectorRef, Component, ElementRef, NgZone, QueryList, ViewChild, ViewChildren, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal,NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { CommonModule } from '@angular/common';
import { ToastrService } from 'ngx-toastr';
import { NgForm } from '@angular/forms';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { AlertService } from 'src/app/_services/alert.service';
import { LocationComponent } from 'src/app/masters/location/location.component';


@Component({
  selector: 'app-addbpp',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './addbpp.component.html',
  styleUrl: './addbpp.component.scss'
})
export class AddbppComponent {

  inputs: { id: any, name: string, code: string, valid_from: string, valid_to: string,
            purchase_tax_id: any, sales_tax_id: any, location_id:any }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeField!: QueryList<ElementRef>;
  loading = false;
  title: any = "BP Project";
    tax_group_list: any = [];
    output_taxgroup_list: any = [];

      is_disabled: boolean = false;
  returnUrl: string | undefined;
  btnName = "Ok";
  positionList: any = [];
    location_list: any = [];

  modalRef: any;
  @ViewChild('f') ngForm: NgForm;
  model: any = {
    id: '',
    name: '',
    is_active: 1
  };
  @Input() itemId: any = { id: "", name: "", is_active: 1 };
  private menuId = 83; // The ID for this menu
  public userPermissions: any = {};
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
     private alertService: AlertService,
    private masterService: MasterdataService,
    public activeModal: NgbActiveModal,
        private mService: NgbModal,

    private warehouseService: WarehouseService,
  ) { }

  ngOnInit() {
    console.log("branchId:", this.itemId);
    if (this.itemId?.id == "") {
      this.title = "Add BP Project";
      this.btnName = "Save";
      this.getNextItem();
    }
    else {
      this.title = "Edit BP Project";
      this.btnName = "Update";
    }
    this.model = this.itemId;
    this.masterService.getDataList().subscribe(dataList => {
      this.inputs = dataList;
    });
    this.getDropdownData();
  }

   
  getAll() {
    this.apiService.get('bpproject')
      .subscribe(
        data => {
          //  console.log(data.message);
          this.positionList = data.data;
          this.inputs = data.data;
          this.inputs.push({ id: '', name: '', code: '', valid_from: '', valid_to: '', purchase_tax_id: '', sales_tax_id: '', location_id:'' });

          //console.log('this.positionList:'+JSON.stringify(this.positionList));
        });
  }

addInput(model: any) {
  if (model && model.name === "") {
    this.toastr.error("Please enter the name", 'Error');
    return;
  }

  if (!this.inputs) {
    this.inputs = []; // Ensure array is initialized
  }

  // 👉 PUSH a new empty object BEFORE rendering new input field
  this.inputs.push({
    id: '',
    name: '',
    code: '',
    valid_from: '',
    valid_to: '',
    purchase_tax_id: '',
    sales_tax_id: '',
    location_id:''
  });

  setTimeout(() => {
    const inputElements = this.inputFields.toArray();
    const lastInputElement = inputElements[inputElements.length - 1];
    if (lastInputElement) {
      lastInputElement.nativeElement.focus(); // Auto-focus new field
    }
  });

  console.log("model:", model);

  // Call save or update
  if (model && model.id === "") {
    this.saveItem(model);
  } else {
    this.updateItem(model);
  }
}


  // addInput(model: any) {
  //   if (model && model.name === "") {
  //     this.toastr.error("Please enter the name", 'Error');
  //     return;
  //   }
  //   if (!this.inputs) {
  //     this.inputs = []; // Initialize inputs array if it's not already initialized
  //   }
  //   // this.inputs.push({ id: '', name: '' });
  //   setTimeout(() => { // Use setTimeout to wait for the input field to be rendered
  //     const inputElements = this.inputFields.toArray();
  //     const lastInputElement = inputElements[inputElements.length - 1];
  //     if (lastInputElement) {
  //       lastInputElement.nativeElement.focus(); // Focus the last input field
  //     }
  //   });
  //   console.log("model:", model);
  //   if (model && model.id === "") {
  //     this.saveItem(model);
  //   }
  //   else {
  //     this.updateItem(model);
  //   }
  // }


  onInputChange(event: any, index: number, field: string) {
    if (field == "name")
      this.inputs[index].name = event.target.value;
    else if (field == "code")
      this.inputs[index].code = event.target.value;
    else if (field == "valid_from")
      this.inputs[index].valid_from = event.target.value;
    else if (field == "valid_to")
      this.inputs[index].valid_to = event.target.value;
     else if (field == "location_id")
      this.inputs[index].location_id = event.target.value;
  }


  send() { this.ngForm.onSubmit(undefined); }
  saveBranchFormsubmit(f: NgForm) {
    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = this.model.id;
    if (itemId == "") {
      this.saveItem(dataModel);
    }
    else {

      this.updateItem(dataModel);
    }


  }

    getTaxRate(code: any): string {
    const uom = this.tax_group_list?.find(item => item.id == code);
    return uom ? uom.rate_percentage : '';
    const uom_output = this.output_taxgroup_list?.find(item => item.id == code);
    return uom_output ? uom_output.rate_percentage : '';
  }



  onchangeTaxcode(value: any,  field: string) {
    console.log('items:', value);
      this.model.tax_rate = this.getTaxRate(value);; // Set globally if needed


    console.log('items:', value);
    //this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    
  }

    openAddLocationeModal(): void {
      const modalOptions: NgbModalOptions = {
        // backdrop: 'static',
        keyboard: false
      };

      const modalRef = this.mService.open(LocationComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
    }

     loadWarehouseData() {
    this.warehouseService.getLocationList().subscribe((data) => this.location_list = data);

  }
  changeLocation(location_id: any) {
    this.warehouseService.getWarehousesByLocationId(this, location_id);
  }
    getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          console.log("datalist", dataList);
          
          // this.sales_emp_list = dataList?.sales_emp_list;
          // this.payment_terms_list = dataList?.payment_terms_list;
          // this.uom_group_list = dataList?.uom_group_list;
          this.location_list = dataList?.location_list;
          // this.cost_center_list = dataList?.cost_center_list;
          // this.item_list = dataList?.item_list;
          this.tax_group_list = dataList?.tax_group_list;
          this.output_taxgroup_list = dataList?.output_taxgroup_list;

          // this.warehouse_list = dataList?.warehouse_list;
          // this.userbranch_list = dataList?.userbranch_list;
          // const defaultBranch = this.userbranch_list.find(item => item.is_default);

        });
  }
  saveItem(model: any) {
 console.log('Saving model:', model); // 👈 Add this line
    this.apiService.post('bpproject/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');

            this.masterService.setProjectDataList(data.data);
            this.modalService.close();
          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('bpproject/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');

            this.masterService.setProjectDataList(data.data);
            this.modalService.close();

          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }

  closeModal() {
    this.activeModal.close();
    // Remove objects with empty id and name properties
    this.positionList = this.positionList.filter((location: { id: any; name: string; }) => location.id !== "" && location.name !== "");
    this.masterService.setDataList(this.positionList);
    console.log(' this.positionList----:', this.positionList)
    this.warehouseService.setBpprojectList(this.positionList);
  }

  getNextItem() {

    //this.isCodeDisable = true;
    this.apiService.post('documentnumbering/getNextItem', { code_type: '', menu_id: this.menuId })
      .subscribe(
        data => {
          //this.model.code = data.data;
           if (data.data != '') {
            this.model.code = data.data;
          }
          else {
            this.model.order_no = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");

            return;
          }
        }
      );

  }

}

