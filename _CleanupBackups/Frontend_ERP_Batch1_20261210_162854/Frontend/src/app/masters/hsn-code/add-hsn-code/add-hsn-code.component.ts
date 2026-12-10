import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';

@Component({
  selector: 'app-add-hsn-code',
  templateUrl: './add-hsn-code.component.html',
  styleUrl: './add-hsn-code.component.scss'
})
export class AddHsnCodeComponent {
  title: any = "Add HSN Code";
  model: any = {
    id: '',
    hsn_code: '',
    hsn_description: '',
    is_active: 1
  };
  
  btnName = "Save";
  loading = false;
  returnUrl: string | undefined;
  
  @Input() branchList: any[];
  @Input() itemId: any = { id: "", hsn_code: "", hsn_description: "", is_active: 1 };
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
    console.log("HSN Code ID:", this.itemId);
    
    if (this.itemId?.id == "") {
      this.title = "Add HSN Code";
      this.btnName = "Save";
    } else {
      this.title = "Edit HSN Code";
      this.btnName = "Update";
    }
    
    this.model = this.itemId;
  }
  
  send() { 
    this.ngForm.onSubmit(undefined); 
  }
  
  saveFormsubmit(f: NgForm) {
    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = this.model.id;
    
    if (itemId == "") {
      this.saveItem(dataModel);
    } else {
      this.updateItem(dataModel);
    }
  }

  saveItem(model: any) {
    this.apiService.post('hsn-code/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setHsnCodeDataList(data.data);
            this.modalService.close();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }

  updateItem(model: any) {
    let itemId = model.id;
    this.apiService.post('hsn-code/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setHsnCodeDataList(data.data);
            this.modalService.close();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }
}