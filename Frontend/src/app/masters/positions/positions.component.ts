
import { ChangeDetectorRef, Component, ElementRef, NgZone, QueryList, ViewChild, ViewChildren, Input } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { CommonModule } from '@angular/common';
import { ToastrService } from 'ngx-toastr';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { LoadingService } from 'src/app/_services/loading.service'; 

 
@Component({
  selector: 'app-positions',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './positions.component.html',
  styleUrl: './positions.component.scss'
})
export class PositionsComponent {

  model: any = {
    id: '', name: '', description: '', is_active: 1
  };
  @Input() itemId: any = { id: '', name: '', description: '', is_active: 1 };
  inputs: { id: any, name: string, description: string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeField!: QueryList<ElementRef>;
   @ViewChild('f') ngForm: NgForm;
  loading = false;
  title: any = "Positions";
  returnUrl: string | undefined;
  btnName = "Ok";
  positionList: any = [];
  modalRef: any;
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
    public activeModal: NgbActiveModal,
    private warehouseService: WarehouseService,
    private loadingService: LoadingService 
  ) { }

  ngOnInit() {
    console.log("branchId:", this.itemId);
    if (this.itemId?.id == "") {
        this.title = "Add Position";
        this.btnName = "Save";
    } else {
        this.title = "Edit Position";
        this.btnName = "Update";
    }
    this.model = this.itemId;
    this.loadingService.show();
    this.masterService.getDataList().subscribe(dataList => {
        this.inputs = dataList;
        this.loadingService.hide();
    });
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


  onInputChange(event: any, index: number, field: string) {
    if (field == "name")
      this.inputs[index].name = event.target.value;
    else if (field == "description")
      this.inputs[index].description = event.target.value;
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

    getAll() {
      this.loadingService.show();
  
      this.apiService.get('positions')
        .subscribe(
          data => {
            this.positionList = data.data;
            this.inputs = data.data;
            this.inputs.push({ id: '', name: '', description: '' });
            this.loadingService.hide();
          },
          error => {
            this.loadingService.hide();
            console.error('Error fetching positions:', error);
          }
        );
  }
  
  saveItem(model: any) {
      this.loadingService.show();
  
      this.apiService.post('positions/add', model)
        .subscribe(
          data => {
            this.loadingService.hide();
            if (data.status == "success") {
              this.toastr.success(data.message, 'Success');
              this.masterService.setPositionsDataList(data.data);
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
  
      this.apiService.post('positions/update/' + itemId, model)
        .subscribe(
          data => {
            this.loadingService.hide();
            if (data.status == "success") {
              this.toastr.success(data.message, 'Success');
              this.masterService.setPositionsDataList(data.data);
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
    this.positionList = this.positionList.filter((location: { id: any; name: string; }) => location.id !== "" && location.name !== "");

    // console.log(' this.positionList----:',  this.positionList)
    this.warehouseService.setPositionList(this.positionList);
  }

}

