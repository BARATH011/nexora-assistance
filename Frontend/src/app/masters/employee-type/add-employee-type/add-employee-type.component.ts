
import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';

@Component({
   selector: 'app-add-employee-type',

  templateUrl: './add-employee-type.component.html',
  styleUrl: './add-employee-type.component.scss'
})
export class AddEmployeeTypeComponent{
  title: any = "Add Employee Type";
  model: any = {
    id: '',
    name: '',
    is_active: 1
  };
  btnName = "Save";
  loading = false;
  returnUrl: string | undefined;
  @Input() employeeTypeList: any[];
  @Input() itemId: any = { id: "", name: "", is_active: 1 };
  @ViewChild('f') ngForm: NgForm;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private toastr: ToastrService,
    private masterService: MasterdataService,
  ) { }

  ngOnInit() {
    console.log("employeeTypeId:", this.itemId);
    if (this.itemId?.id == "") {
      this.title = "Add Employee Type";
      this.btnName = "Save";
    }
    else {
      this.title = "Edit Employee Type";
      this.btnName = "Update";
    }
    this.model = this.itemId;
  }

  send() { 
    this.ngForm.onSubmit(undefined); 
  }

  saveEmployeeTypeFormSubmit(f: NgForm) {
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

  saveItem(model: any) {
    this.apiService.post('employeetype/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setEmployeeTypeDataList(data.data);
            this.modalService.close();
          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }

  updateItem(model: any) {
    let itemId = model.id;
    this.apiService.post('employeetype/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            // this.masterService.setEmployeeTypeDataList(data.data);
            this.modalService.close();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }
}