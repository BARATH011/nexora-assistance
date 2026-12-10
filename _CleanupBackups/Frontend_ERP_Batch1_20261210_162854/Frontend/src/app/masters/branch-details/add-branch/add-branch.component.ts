import { ChangeDetectorRef, Component, EventEmitter, Input, NgZone, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { BranchComponent } from 'src/app/masters/branch/branch.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';
@Component({
  selector: 'app-add-branch',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-branch.component.html',
  styleUrl: './add-branch.component.scss'
})
export class AddBranchComponent {
 
  // title: any = "Add Branch";
  model: any = {
    id: '',
    branch_code: "",
    branch_name: "",
    company_id: '',
    is_active: 1
  };
  loading = false;
  returnUrl: string | undefined;
  @Input() openWin: string;
  @Input() branchList: any[];
  @Input() itemId: any = { id: "", branch_code: "", branch_name: "", company_id: '', is_active: 1 };
  //@Output() saveBranch = new EventEmitter<any>();
  // @Output() updateBranch = new EventEmitter<any>();
  @Input('title') title!: string;
  branchComonent: any;
  btnName = "Save";
  @ViewChild('f') ngForm: NgForm;
  company_list: any = [];
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private branchComponent: BranchComponent,
    public activeModal: NgbActiveModal,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
  ) { }

  ngOnInit() {
    if (this.itemId?.id == "") {
      // this.title = "Add Branch";
      this.btnName = "Save";
    }
    else {
      // this.title = "Edit Branch";
      this.btnName = "Update";
    }
    this.model = this.itemId;
    // this.getDropdownData();
  }

  send() { this.ngForm.onSubmit(undefined); }

  saveBranchFormsubmit(f: NgForm) {
    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = this.model.id;
    if (itemId == "") {
      this.saveBranch(dataModel);
    }
    else {

      this.updateBranch(dataModel);
    }


  }

  saveBranch(model: any) {

    this.apiService.post('branch-details/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setBranchDataList(data.data);
            if (this.openWin == "busiesspartner") {
              this.model.close();
            }
            else {
              this.modalService.close();
            }

          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });

  }

  updateBranch(model: any) {

    let itemId = model.id;
    this.apiService.post('branch-details/update/' + itemId, model)
      .subscribe(
        data => {

          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            //this.branchList = data.data;

            // this.cdr.detectChanges();
            this.masterService.setBranchDataList(data.data);
            this.modalService.close();

          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }


  getDropdownData() {
    this.apiService.get('branch-details/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.company_list = dataList?.company_list;

        });
  }

}
