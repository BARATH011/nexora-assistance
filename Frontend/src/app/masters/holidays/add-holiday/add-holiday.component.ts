import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { AlertService } from 'src/app/_services/alert.service';
import { ApiService } from 'src/app/_services/api.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { UserAccessService } from 'src/app/_services/user-access.service';

@Component({
  selector: 'app-add-holiday',
  // standalone: true,
  // imports: [],
  templateUrl: './add-holiday.component.html',
  styleUrl: './add-holiday.component.scss'
})
export class AddHolidayComponent {

  // title : any = "Add Holiday";
  model: any = {
    id: '',
    name: '',
    items: [{ id: '', start_date: '', end_date: '', remarks: '' }]
  };
  btnName = "Save";
  loading = false;
  returnUrl: string | undefined;
  @Input() branchList: any[];
  @Input() itemId: any = { id: "", branch_code: "", branch_name: "" };
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  branchComonent: any;
  @ViewChild('f') ngForm: NgForm;
  // private menuId = 117; // The ID for this menu
  public userPermissions: any = {};

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,

    private toastr: ToastrService,
    private masterService: MasterdataService,
    private alertService: AlertService,
    public activeModal: NgbActiveModal,
    private userAccessService: UserAccessService
  ) { }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    // this.title = this.userPermissions.title;

    console.log("branchId:", this.itemId);
    if (this.itemId?.id == "") {
      //this.title = "Add " + this.title;
      this.btnName = "Save";
    }
    else {
      //this.title = "Edit " + this.title;
      this.btnName = "Update";
      this.getItemData(this.itemId?.id);
    }
    // this.model = this.itemId ;
  }

  getItemData(item_id: any) {
    this.apiService.get('holidays/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.addInput('');
        }
      );
  }


  send() { this.ngForm.onSubmit(undefined); }
  saveBranchFormsubmit(f: NgForm) {
    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = this.model.id;

    
    const itemsData = this.model.items.filter(existingItem => existingItem.start_date && existingItem.start_date !== '');

    if (itemsData.length == 0) {
      this.alertService.showAlert("Warning!", `Holidays Details should not be left empty.`, "warning");
      return;
    }

    if (itemId == "") {
      this.saveItem(dataModel);
    }
    else {

      this.updateItem(dataModel);
    }


  }

  saveItem(model: any) {

    this.apiService.post('holidays/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
            //this.modalService.close();
            this.activeModal.close();
          }
          else {
            this.toastr.success(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('holidays/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
            //this.modalService.close();
            this.activeModal.close();
          } else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }

  addInput(item: any) {
    const allItemsHaveIds = this.model.items.every(item => item.start_date != '');
    if (allItemsHaveIds) {
      this.model.items.push({
        id: '',
        start_date: '',
        end_date: '',
        remarks: ''
      });


    }
  }
}
