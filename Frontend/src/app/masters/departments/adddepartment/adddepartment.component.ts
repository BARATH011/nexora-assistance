import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';

@Component({
  selector: 'app-adddepartment',

  templateUrl: './adddepartment.component.html',
  styleUrl: './adddepartment.component.scss'
})
export class AdddepartmentComponent {
  title: any = "Add Department";
  model: any = {
    id: '',
    name: '',
    is_active: 1
  };
  btnName = "Save";
  loading = false;
  returnUrl: string | undefined;
  @Input() branchList: any[];
  @Input() itemId: any = { id: "", branch_code: "", branch_name: "" };
  //@Output() saveItem = new EventEmitter<any>();
  // @Output() updateItem = new EventEmitter<any>();
  branchComonent: any;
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
    console.log("branchId:", this.itemId);
    if (this.itemId?.id == "") {
      this.title = "Add Department";
      this.btnName = "Save";
    }
    else {
      this.title = "Edit Department";
      this.btnName = "Update";
    }
    this.model = this.itemId;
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

  saveItem(model: any) {

    this.apiService.post('department/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            // this.getAll();

            this.masterService.setDepartmentDataList(data.data);

            this.modalService.close();


          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('department/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');

            this.masterService.setDepartmentDataList(data.data);

            this.modalService.close();

          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }
} 
