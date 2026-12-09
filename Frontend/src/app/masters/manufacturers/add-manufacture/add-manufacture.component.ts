import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { UserAccessService } from 'src/app/_services/user-access.service';

@Component({
  selector: 'app-add-manufacture',
  // standalone: true,
  // imports: [],
  templateUrl: './add-manufacture.component.html',
  styleUrl: './add-manufacture.component.scss'
})
export class AddManufactureComponent {


  title: any = "Add Manufacturer";
  model: any = {
    id: '', name: '', is_active: 1
  };
  btnName = "Save";
  loading = false;
  returnUrl: string | undefined;
  @Input() branchList: any[];
  @Input() itemId: any = { id: '', name: '', is_active: 1 };

  branchComonent: any;
  @ViewChild('f') ngForm: NgForm;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,

    private toastr: ToastrService,
    private masterService: MasterdataService,

    public activeModal: NgbActiveModal,
    private userAccessService: UserAccessService
  ) { }

  ngOnInit() {
    console.log("branchId:", this.itemId);
    if (this.itemId?.id == "") {
      this.title = "Add Manufacturer";
      this.btnName = "Save";
    }
    else {
      this.title = "Edit Manufacturer";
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

    this.apiService.post('manufacture/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setManufactureDataList(data.data);
            this.modalService.close();
           // this.activeModal.close();
          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('manufacture/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setManufactureDataList(data.data);
            this.modalService.close();
           // this.activeModal.close();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }
}
