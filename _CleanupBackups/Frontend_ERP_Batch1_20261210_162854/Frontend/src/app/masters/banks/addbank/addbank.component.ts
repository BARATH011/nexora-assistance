import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';

import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindcaComponent } from '../../accounts/findca/findca.component';

@Component({
  selector: 'app-addbank',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './addbank.component.html',
  styleUrl: './addbank.component.scss'
})

export class AddbankComponent {

  title: any = "Add Bank";
  model: any = {
    id: '',
    bank_code: '',
    bank_name: '',
    country_id: '',
    is_active: 1
  };
  loading = false;
  returnUrl: string | undefined;
  @Input() branchList: any[];
  @Input() itemId: any = {
    id: '',
    bank_code: '',
    bank_name: '',
    country_id: '',
    is_active: 1
  };
  dataList: any;
  country_list: any;
  btnName: string;
  @ViewChild('f') ngForm: NgForm;
  searchIconActive: boolean;
  selectedItems: any;
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private mService: NgbModal,
    private apiService: ApiService,
    private toastr: ToastrService,
    private masterService: MasterdataService,
  ) { }

  ngOnInit() {
    console.log("branchId:", this.itemId);
    if (this.itemId?.id == "") {
      this.title = "Add Bank";
      this.btnName = "Save";
    }
    else {
      this.title = "Edit Bank";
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
      this.saveItem(dataModel);
    }
    else {

      this.updateItem(dataModel);
    }


  }

  saveItem(model: any) {

    this.apiService.post('banks/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            // this.getAll();
            this.dataList = data.data;
            this.masterService.setBankDataList(data.data);
            console.log('this.dataList:' + JSON.stringify(this.dataList));
            this.modalService.close();


          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('banks/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            //this.branchList = data.data;
            //this.getAll();
            this.masterService.setBankDataList(data.data);
            this.modalService.close();

          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }
  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;

          this.country_list = dataList?.country_list;

          //  console.log('this.country_list:'+JSON.stringify(this.country_list));
        });
  }


  toggleSelected(event: any, item: any, index: any) {
    // Set 'is_selected' to false for all items and true for the selected item
    this.model.credit_card.forEach(rowitem => rowitem.is_selected = false);
    item.is_selected = true;

    // Set selectedItems to reference the selected item
    this.selectedItems = item;
  }



  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "gl_accounts") {
      modalRef = this.mService.open(FindcaComponent, modalOptions);
      
     
      modalRef.componentInstance.accountType = 'bank';
      
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.gl_account_id = item.id;
        this.model.gl_accounts = item;

        console.log('this.country_list:' + JSON.stringify(this.model.accounts));
        modalRef.close();
      });
    }

  }
} 
