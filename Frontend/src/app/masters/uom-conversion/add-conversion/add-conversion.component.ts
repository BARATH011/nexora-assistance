import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { UomConversionComponent } from '../uom-conversion.component';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-add-conversion',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-conversion.component.html',
  styleUrl: './add-conversion.component.scss',

})
export class AddConversionComponent {


  title: any = "Add UoM Conversion Factor";
  model: any = {
    id: '',
    name: '',
    is_active: 1
  };
  loading = false;
  returnUrl: string | undefined;
  @Input() branchList: any[];
  @Input() itemId: any = { id: "", base_uom_id: "", base_uom_name:'' ,additional_uom_id:'', additional_uom_name:'' ,conversion_factor:'', round_up:0, is_active: 1 };
  //@Output() saveItem = new EventEmitter<any>();
  //@Output() updateItem = new EventEmitter<any>();
  branchComonent: any;
  btnName: string;
  @ViewChild('f') ngForm: NgForm;
  uom_groups_list: any = [];
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private parentComponent: UomConversionComponent,
    private toastr: ToastrService,
    private masterService: MasterdataService
  ) { }

  ngOnInit() {
    console.log("branchId:", this.itemId);
    if (this.itemId?.id == "") {
      this.title = "Add UoM Conversion Factor";
      this.btnName = "Save";
    }
    else {
      this.title = "Edit UoM Conversion Factor";
      this.btnName = "Update";
    }
    this.model = this.itemId;
    this.getDropdownData()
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


  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.uom_groups_list = dataList?.uom_group_list;
        })
  }

  saveItem(model: any) {

    this.apiService.post('uomconversion/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setUomConvertDataList(data.data);
            this.modalService.close();
          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('uomconversion/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setUomConvertDataList(data.data);
            this.modalService.close();

          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }
}
