import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';

import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { UserAccessService } from 'src/app/_services/user-access.service';

@Component({
  selector: 'app-add-opportunity',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-opportunity.component.html',
  styleUrl: './add-opportunity.component.scss'
})
export class AddOpportunityComponent {

  // title: any = "Add Opportunity";
  model: any = {
    id: '',
    name: '',
    is_active: 1
  };
  loading = false;
  returnUrl: string | undefined;
  @Input() branchList: any[];
  @Input() itemId: any = { 
      id: '',
    name: '',
    is_active: 1,
    targetbp: [
      { id: '', internal: '', bp_id: '', bp_code: '', bp_name: '', create_activity: '', status: 'Active', first_name: '', title: '', email: '', mobile: '', response: '', response_type: '', document_type: '', show_bp_document: '', document_id: '', document_no: '' }
    ],
    interestrange:[
      {id:'', description:'', primary:''}
    ],
     items:[
      {id:'', item_id:'', item_no:'', item_name:'', item_type:'', item_group_id:''}
     ]  
  };
   @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @Input() state: any;
  // @Input() itemId: any = { id: '' };
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  //@Output() saveItem = new EventEmitter<any>();
  //@Output() updateItem = new EventEmitter<any>();
  branchComonent: any;
  btnName: string;
  @ViewChild('f') ngForm: NgForm;
  uom_groups_list: any = [];
  // private menuId = 2174; 
  public userPermissions: any = {};
  editMode: boolean = false;
  types = "crm_opportunity";
  campaign_type_list: any = ['Meeting'];
  status_list: any = ['Open', 'Finished', 'Canceled'];
  response_type_list: any = ['Interested', 'Not Interested'];
  document_type_list: any = ['Sales Opportunity', 'Sales Quotations', 'Sales Orders', 'Deliveries', 'A/R Invoices', 'Purchase Opportunity', 'Purchase Quotations', 'Purchase Orders', 'Goods Receipt POs', 'A/P Invoices']

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private userAccessService: UserAccessService,
    private toastr: ToastrService,
    private masterService: MasterdataService
  ) { }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);

    let title = this.userPermissions.title;
    console.log("branchId:", this.itemId);
    if (this.itemId?.id == "") {
      this.title = "Add " + title;
      this.btnName = "Save";
    }
    else {
      this.title = "Edit " + title;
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

    this.apiService.post('crmopportunity/add', model)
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
    this.apiService.post('crmopportunity/update/' + itemId, model)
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

  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
    console.log('Updated Attachments List:', this.model.attachments_list);
  }
}
