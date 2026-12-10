import { ChangeDetectorRef, Component, ElementRef, Input, NgZone, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { NgForm } from '@angular/forms';
import { LoadingService } from 'src/app/_services/loading.service';
import { StatesComponent } from '../states/states.component';


@Component({
  selector: 'app-location',
  //standalone: true,
  //imports: [SharedModule],
  templateUrl: './location.component.html',
  styleUrl: './location.component.scss'
})
export class LocationComponent {
  loading = false;

  returnUrl: string | undefined;
  // btnName = "Ok";

  inputs: { id: any, name: string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;

  model: any = {
    id: '',
    name: '',
    is_active: 1
  };
  btnName = "Save";


  @Input() branchList: any[];
  @Input() itemId: any = {
    id: '',
    name: '',
    is_active: 1
  };
  //@Output() saveItem = new EventEmitter<any>();
  // @Output() updateItem = new EventEmitter<any>();
  branchComonent: any;
  @ViewChild('f') ngForm: NgForm;
  country_list: any;

  state_list: any = [];
  locationList: any = [];
  modalRef: any;
  @Input() state: any;
  // @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  editMode: boolean;
  gst_type_list: any = ['Regular/TDS/ISD'];
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private mService: NgbModal,
    public activeModal: NgbActiveModal,
    private warehouseService: WarehouseService,
    private loadingService: LoadingService
  ) { }

  ngOnInit() {
    // this.getAll();
    // this.masterService.getDataList().subscribe(dataList => {
    //   this.inputs = dataList;
    // });
    // if (this.itemId?.id == "") {
    //   this.title = "Add Location";
    //   this.btnName = "Save";
    // }
    // else {
    //   this.title = "Edit Location";
    //   this.btnName = "Update";
    // }
    // this.model = this.itemId;

     console.log("branchId:", this.itemId);
    if (this.itemId?.id == "") {
      this.title = "Add Location";
      this.btnName = "Save";
    }
    else {
      // this.title = "Edit Location";
      this.editMode = true;
      this.btnName = "Update";
      this.getItemData(this.itemId?.id);
      setTimeout(() => {
        this.selectCountry(this.model.country_id);
      }, 2000);
    }

    this.getDropdownData();
  }

  
  getItemData(item_id) {
    this.apiService.get('location/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
        }
      );
  }

  selectCountry(country_id: any) {

    for (var i = 0; i < this.country_list.length; i++) {
      if (this.country_list[i].id == country_id) {
        this.state_list = this.country_list[i]?.state_list;

      }
    }
  }


  addInput(model: any) {
    if (model && model.name === "") {
      this.toastr.error("Please enter the name", 'Error');
      return;
    }
    if (!this.inputs) {
      this.inputs = []; // Initialize inputs array if it's not already initialized
    }
    // this.inputs.push({ id: '', name: '' });
    setTimeout(() => { // Use setTimeout to wait for the input field to be rendered
      const inputElements = this.inputFields.toArray();
      const lastInputElement = inputElements[inputElements.length - 1];
      if (lastInputElement) {
        lastInputElement.nativeElement.focus(); // Focus the last input field
      }
    });
    console.log("model:", model);
    if (model && model.id === "") {
      this.saveItem(model);
    }
    else {
      this.updateItem(model);
    }
  }

  onInputChange(event: any, index: number) {
    this.inputs[index].name = event.target.value;
  }

  send() { this.ngForm.onSubmit(undefined); }
  saveBranchFormsubmit(f: NgForm) {
         if (this.model.gst_no) {
      this.model.gst_no = this.model.gst_no.trim().toUpperCase();
    }

   
    if (this.model.gst_no && !this.validateGST(this.model.gst_no)) {
      this.toastr.error('Invalid GST number format. GST must be maximum 15 alphanumeric characters', 'Validation Error');
      return;
    }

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


  getAll() {
    this.loadingService.show();

    this.apiService.get('location')
      .subscribe(
        data => {
          this.locationList = data.data;
          this.inputs = data.data;
          this.inputs.push({ id: '', name: '' });
          this.loadingService.hide();
        },
        error => {
          this.loadingService.hide();
          console.error('Error fetching locations:', error);
        }
      );
  }

    validateGST(gst: string): boolean {
    if (!gst) return false;
  
    const gstRegex = /^[0-9A-Za-z]{1,15}$/;
    return gstRegex.test(gst);
  }

  saveItem(model: any) {
    this.loadingService.show();
  
    this.apiService.post('location/add', model)
      .subscribe(
        data => {
          this.loadingService.hide();
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.locationList = data.data;
            this.inputs = data.data;
            this.warehouseService.setLocationList(data.data);
            this.activeModal.close();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        }
      );
  }

  updateItem(model: any) {
    let itemId = model.id;
    this.loadingService.show();

    this.apiService.post('location/update/' + itemId, model)
      .subscribe(
        data => {
          this.loadingService.hide();
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.locationList = data.data;
            this.inputs = data.data;
            this.warehouseService.setLocationList(data.data);
            this.activeModal.close();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        }
      );
  }

  closeModal() {
    this.activeModal.close();
    // Remove objects with empty id and name properties
    this.locationList = this.locationList.filter((location: { id: any; name: string; }) => location.id !== "" && location.name !== "");

    console.log(' this.locationLit----:', this.locationList)
    this.warehouseService.setLocationList(this.locationList);
  }

  openAddStatesModal(country_id: any): void {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false
    };

    const modalRef = this.mService.open(StatesComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.country_id = country_id;

  }

  getDropdownData() {
    this.apiService.get('warehouses/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;

          this.country_list = dataList?.country_list;
          this.state_list = dataList?.state_list;
        });
  }

}
