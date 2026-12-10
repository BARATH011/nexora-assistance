import { ChangeDetectorRef, Component, EventEmitter, Input, NgZone, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';

import { ToastrService } from 'ngx-toastr';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FinditemComponent } from '../../items/finditem/finditem.component';
import { FindcaComponent } from '../../accounts/findca/findca.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-addtechnical',
  standalone:true,
  imports:[SharedModule],
  templateUrl: './addtechnical.component.html',
  styleUrl: './addtechnical.component.scss'
})
export class AddtechnicalComponent {
  
    title : any = "Add Technical Specification";
    model: any = { 
      name:'',
      is_active:true
    };
    btnName:any;
    loading = false;
    returnUrl: string | undefined;
    @Input() branchList: any[];
    @Input() itemId: any = { id: "", branch_code:"", branch_name:""};
    // @Output() saveItem = new EventEmitter<any>();
    // @Output() updateItem = new EventEmitter<any>();
    branchComonent: any;
    @ViewChild('f') ngForm: NgForm;
    country_list: any;
    location_list: any;
    accounting_list: any;
    order_intervals_list: any;
    uom_group_list:any;
    procurement_method_list: any;
    valuation_method_list: any;
    planning_method_list: any;
    issue_method_list: any;
    gl_accounts_list: any;
    uom_groups_list: any;
    searchIconActive: boolean;
    constructor(
      private route: ActivatedRoute,
      private router: Router,
      private modalService : ModalService,
      private apiService : ApiService,
      private mService: NgbModal,
      private cdr: ChangeDetectorRef,
      private zone: NgZone,
      private toastr: ToastrService,
      private masterService: MasterdataService,
      ) { }
      
    ngOnInit() {
      console.log("branchId:", this.itemId);
      if(this.itemId?.id == "")
        {
          this.title = "Add Technical Specification";
          this.btnName = "Save";
          this.getNextItem();
        }
        else {
          this.title = "Edit Technical Specification";
          this.btnName = "Update";
          this.getItemData(this.itemId?.id);
        }
      this.model = this.itemId ;
      this.getDropdownData();
    }
    send() {    this.ngForm.onSubmit(undefined); }
    saveBranchFormsubmit(f:NgForm) {
      let dataModel = this.model;
            console.log("dataModel:",dataModel)
            let itemId = this.model.id;
        if(itemId == "")
          {
            this.saveItem(dataModel);
          }
          else 
          {
             
            this.updateItem(dataModel);
          }
           
          
   }

   
  getNextItem() {
    this.apiService.get('technicalspecification/getNextItem')
      .subscribe(
        data => {
          this.model.code = data.data;
          this.model.is_active=true
        }
      );
  }
  
   getItemData(item_id)
   {
      this.apiService.get('technicalspecification/'+item_id)
             .subscribe(
                 data => {
                  this.model = data.data;
                  //this.model.selected_whse = [];
                 }
                );
    }
  
   saveItem(model: any){
    
    this.apiService.post('technicalspecification/add', model)
    .subscribe(
        data => {
          if(data.status == "success")
          {    
            this.toastr.success(data.message, 'Success');
           // this.getAll();
           
           this.masterService.setTechSpecDataList(data.data);
          this.modalService.close();
           
         
          }
          else{
            this.toastr.error(data.message, 'Error');
          }
        });
     
   }
  
   updateItem(model: any){
     
    let itemId = model.id;
    this.apiService.post('technicalspecification/update/'+itemId, model)
    .subscribe(
        data => {
          if(data.status == "success")
          {    
            this.toastr.success(data.message, 'Success');
            this.masterService.setTechSpecDataList(data.data);
           this.modalService.close();
           
          }else{
            this.toastr.error(data.message, 'Error');
          }
        });
   }
  
   getDropdownData()
   {
      this.apiService.get('items/getDropdownData')
             .subscribe(
                 data => {
                   //  console.log(data.message);
                    var dataList = data.data;
                    
                    this.country_list = dataList?.country_list;
                     
                    this.location_list = dataList?.location_list;
                    this.accounting_list = dataList?.accounting_list;
                    this.order_intervals_list = dataList?.order_intervals_list;
                    this.planning_method_list = dataList?.planning_method_list,
                    this.procurement_method_list = dataList?.procurement_method_list,
                    this.issue_method_list = dataList?.issue_method_list;
                    this.gl_accounts_list = dataList?.gl_accounts_list;
                    this.valuation_method_list = dataList?.valuation_method_list;
                    this.uom_groups_list = dataList?.uom_groups_list;
  
                    this.accounting_list.forEach(item =>{  
                      item.account_id =  item.id ;
                      item.account_no = '';
                      item.account_name = '';
                      item.id = ''; 
                    });
                    // Check if this.model.accounts is defined and an array
                    if (!Array.isArray(this.model.accounts)) {
                      this.model.accounts = [];
                    }
  
                    if (this.model.accounts.length === 0) {
                      this.model.accounts = this.accounting_list;
                    }
                    
                  //  console.log('this.country_list:'+JSON.stringify(this.model.accounts));
                 });
   }
  
     
   toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }
   
   openAddModal(type:string, index:any=''):void{
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
        keyboard: false,
        size:'lg'
      };
      let  modalRef :any;
      if(type =="accounts")
        {
          modalRef = this.mService.open(FindcaComponent, modalOptions);
         // modalRef.componentInstance.item_listed = 3; //purchase item
          modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
            // Check if warehouse with the same id already exists in selected_whse
            //this.model.accounts[index].account_id = this.model.accounts[index].id;
            this.model.accounts[index].ca_account_id = item.id;
            this.model.accounts[index].account_no = item.account_no;
            this.model.accounts[index].account_name  = item.account_name;
            //this.model.accounts[index].id = '';
            console.log('this.country_list:'+JSON.stringify(this.model.accounts));
            modalRef.close();
          });
        }
      }
  }
  