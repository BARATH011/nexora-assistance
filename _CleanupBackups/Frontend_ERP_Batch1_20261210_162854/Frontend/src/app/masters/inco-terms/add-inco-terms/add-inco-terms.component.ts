import { ChangeDetectorRef, Component, EventEmitter, Input, NgZone, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { BranchComponent } from 'src/app/masters/branch/branch.component';
import { WarehouseService } from 'src/app/_services/warehouse.service';



@Component({
  selector: 'app-add-inco-terms',

  templateUrl: './add-inco-terms.component.html',
  styleUrl: './add-inco-terms.component.scss'
})
export class AddIncoTermsComponent {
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
    incolist: any = [];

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
        private warehouseService: WarehouseService,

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
    this.getDropdownData();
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

    this.apiService.post('incoterms/add', model)

      .subscribe(
      data => {
        if(data.status == "success")
        {
          this.toastr.success(data.message, 'Success');
         // this.getAll();
         this.incolist = data.data;
         this.cdr.detectChanges();
      //   console.log('this.dataList:'+JSON.stringify(this.dataList));

        //this.masterService.setDataList(data.data);
          this.warehouseService.setIncoTermsDataList(data.data);

          this.modalService.close();
        }
        else{
          this.toastr.error(data.message, 'Error');
        }
      });



  }

  updateBranch(model: any) {

    let itemId = model.id;
    this.apiService.post('incoterms/update/' + itemId, model)
      .subscribe(
        data => {

           if(data.status == "success")
        {
          this.toastr.success(data.message, 'Success');
         // this.getAll();
         this.incolist = data.data;
         this.cdr.detectChanges();
      //   console.log('this.dataList:'+JSON.stringify(this.dataList));

        //this.masterService.setDataList(data.data);
          this.warehouseService.setIncoTermsDataList(data.data);

          this.modalService.close();
        }
        else{
          this.toastr.error(data.message, 'Error');
        }
        });
  }


  getDropdownData() {
    this.apiService.get('incoterms/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.company_list = dataList?.company_list;

        });
  }

  //   closeModal() {
  //   this.activeModal.close();
  //   // Remove objects with empty id and name properties
  //   this.incolist = this.incolist.filter((icon_term: { id: any; icon_term: string; }) => location.id !== "" && location.icon_term !== "");

  //   console.log(' this.incolist----:', this.incolist)
  //  // this.warehouseService.incolist(this.incolist);
  // }

}
