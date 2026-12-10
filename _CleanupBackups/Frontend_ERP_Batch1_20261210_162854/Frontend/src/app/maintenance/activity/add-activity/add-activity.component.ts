import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
@Component({
  selector: 'app-add-activity',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-activity.component.html',
  styleUrl: './add-activity.component.scss'
})
export class AddActivityComponent {


  title: any = "Add Currency";
  model: any = {
    id: "",
    category_id: '',
    name: '',
    cost_center1: '',
    cost_center2: '',
    cost_center3: '',
    cost1: '',
    cost2: '',
    cost3: '',
    remarks: '',
    is_active: 1,
  };
  btnName = "Save";
  loading = false;
  returnUrl: string | undefined;
  @Input() branchList: any[];
  @Input() itemId: any = {  id: "",
    category_id: '',
    name: '',
    cost_center1: '',
    cost_center2: '',
    cost_center3: '',
    cost1: '',
    cost2: '',
    cost3: '',
    remarks: '',
    is_active: 1, };
  vehicle_category_list: any;
  branchComonent: any;
  @ViewChild('f') ngForm: NgForm;
  private menuId = 131; // The ID for this menu
  public userPermissions: any = {};
  cost_center_list: any;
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
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title;

    console.log("branchId:", this.itemId);
    if (this.itemId?.id == "") {
      this.title = "Add " + this.title;
      this.btnName = "Save";
    }
    else {
      this.title = "Edit " + this.title;
      this.btnName = "Update";
    }
    this.model = this.itemId;
    this.getDropdownData();
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;

          this.cost_center_list = dataList?.cost_center_list;
          this.vehicle_category_list = dataList?.vehicle_category_list;

        });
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

    this.apiService.post('activity/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setActivityDataList(data.data);
            //this.modalService.close();
            this.activeModal.close();
          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('activity/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setActivityDataList(data.data);
            //this.modalService.close();
            this.activeModal.close();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }
}
