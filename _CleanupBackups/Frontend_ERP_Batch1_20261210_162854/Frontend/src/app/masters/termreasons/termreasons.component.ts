
import { ChangeDetectorRef, Component, ElementRef, NgZone, QueryList, ViewChild, ViewChildren, Input } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { CommonModule } from '@angular/common';
import { ToastrService } from 'ngx-toastr';
import { LoadingService } from 'src/app/_services/loading.service'; 

  
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
@Component({
  selector: 'app-termreasons',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './termreasons.component.html',
  styleUrl: './termreasons.component.scss'
})
export class TermreasonsComponent {
  model: any = {
    id: '', name: '', description: '', is_active: 1
  };
  @Input() itemId: any = { id: '', name: '', description: '', is_active: 1 };
  inputs: { id: any, name: string, description: string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeField!: QueryList<ElementRef>;
  loading = false;
  title: any = "Positions";
  returnUrl: string | undefined;
  btnName = "Ok";
  modalRef: any;
  positionList: any = [];
  @ViewChild('f') ngForm: NgForm;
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
      this.title = "Add Termination Reason";
      this.btnName = "Save";
    }
    else {
      this.title = "Edit Termination Reason";
      this.btnName = "Update";
    }
    this.model = this.itemId;
    this.masterService.getTermreasonDataList().subscribe(dataList => {
      this.inputs = dataList;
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
    
    this.apiService.get('terminationreasons')
      .subscribe(
        data => {
          this.positionList = data.data;
          this.inputs = data.data;
          this.inputs.push({ id: '', name: '', description: '' });
          this.loadingService.hide();
        },
        error => {
          this.loadingService.hide();
          console.error('Error fetching termination reasons:', error);
        }
      );
}

saveItem(model: any) {
    this.loadingService.show();
    
    this.apiService.post('terminationreasons/add', model)
      .subscribe(
        data => {
          this.loadingService.hide();
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setTermreasonDataList(data.data);
            this.modalService.close();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        }
      );
}

updateItem(model: any) {
    let itemId = model.id;
    this.loadingService.show();
    
    this.apiService.post('terminationreasons/update/' + itemId, model)
      .subscribe(
        data => {
          this.loadingService.hide();
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setTermreasonDataList(data.data);
            this.modalService.close();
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
    this.warehouseService.setTermreasonList(this.positionList);
  }

}

