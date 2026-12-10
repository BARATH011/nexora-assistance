import { ChangeDetectorRef, Component, EventEmitter, Input, NgZone, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';

import { ToastrService } from 'ngx-toastr';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';

import { FindcaComponent } from '../../accounts/findca/findca.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FindbppComponent } from '../../bpproject/findbpp/findbpp.component';

@Component({
  selector: 'app-addfreight',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './addfreight.component.html',
  styleUrl: './addfreight.component.scss'
})
export class AddfreightComponent {
 
 
  title : any = "Add Freight - Setup";
  model: any = { 
    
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
  input_taxgroup_list: any;
  output_taxgroup_list: any;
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
        this.title = "Add Freight - Setup";
        this.btnName = "Save";
        this.loadCompanyRows();
      }
      else {
        this.title = "Edit Freight - Setup";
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

 loadCompanyRows()
 {
    this.apiService.get('freightsetup/0')
           .subscribe(
               data => {
                this.model.company_accounts = data?.data?.company_accounts || [];
               }
              );
  }

 getItemData(item_id)
 {
    this.apiService.get('freightsetup/'+item_id)
           .subscribe(
               data => {
                this.model = data.data;
                //this.model.selected_whse = [];
               }
              );
  }

 saveItem(model: any){
  
  this.apiService.post('freightsetup/add', model)
  .subscribe(
      data => {
        if(data.status == "success")
        {    
          this.toastr.success(data.message, 'Success');
         // this.getAll();
         
         this.masterService.setDataList(data.data);
        this.modalService.close();
         
       
        }
        else{
          this.toastr.success(data.message, 'Error');
        }
      });
   
 }

 updateItem(model: any){
   
  let itemId = model.id;
  this.apiService.post('freightsetup/update/'+itemId, model)
  .subscribe(
      data => {
        if(data.status == "success")
        {    
          this.toastr.success(data.message, 'Success');
          this.masterService.setDataList(data.data);
         this.modalService.close();
         
        }else{
          this.toastr.success(data.message, 'Error');
        }
      });
 }

 getDropdownData()
 {
    this.apiService.get('common/getDropdownData')
           .subscribe(
               data => {
                 //  console.log(data.message);
                  var dataList = data.data;
                  
                  this.input_taxgroup_list = dataList?.input_taxgroup_list;
                  this.output_taxgroup_list = dataList?.output_taxgroup_list;
                   
                 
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
    if(type =="revenue_accounts")
      {
        modalRef = this.mService.open(FindcaComponent, modalOptions);
       // modalRef.componentInstance.item_listed = 3; //purchase item
        modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
          // Check if warehouse with the same id already exists in selected_whse
          //this.model.accounts[index].account_id = this.model.accounts[index].id;
          this.model.revenue_account_id = item.id;
          this.model.revenue_account = item;
          
           
          modalRef.close();
        });
      }
      else if(type =="expense_accounts")
        {
          modalRef = this.mService.open(FindcaComponent, modalOptions);
         // modalRef.componentInstance.item_listed = 3; //purchase item
          modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
            // Check if warehouse with the same id already exists in selected_whse
            //this.model.accounts[index].account_id = this.model.accounts[index].id;
            this.model.expense_account_id = item.id;
            this.model.expense_account = item;
            
             
            modalRef.close();
          });
        }
        else if(type =="company_revenue")
          {
            modalRef = this.mService.open(FindcaComponent, modalOptions);
            modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
              this.model.company_accounts[index].revenue_account_id = item.id;
              this.model.company_accounts[index].revenue_account = item;
              modalRef.close();
            });
          }
        else if(type =="company_expense")
          {
            modalRef = this.mService.open(FindcaComponent, modalOptions);
            modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
              this.model.company_accounts[index].expense_account_id = item.id;
              this.model.company_accounts[index].expense_account = item;
              modalRef.close();
            });
          }
        else if(type =="bp_project")
          {
            modalOptions = {
              // backdrop: 'static',
                keyboard: false,
                size:'lg'
              };
            modalRef = this.mService.open(FindbppComponent, modalOptions);
            modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
              // Check if warehouse with the same id already exists in selected_whse
              //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
              this.model.bp_project = item;
              this.model.bp_project_id = item.id ;
              
              modalRef.close();
            });
          }
    }
}
