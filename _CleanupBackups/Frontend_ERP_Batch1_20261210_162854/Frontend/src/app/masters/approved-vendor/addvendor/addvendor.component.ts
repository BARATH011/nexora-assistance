import { Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
 

import { MasterdataService } from 'src/app/_services/masterdata.service';

import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { WarehouseService } from 'src/app/_services/warehouse.service';

import { TreeNode } from 'src/app/_interface/tree-node';
import { LocationComponent } from 'src/app/masters/location/location.component';
import { StatesComponent } from 'src/app/masters/states/states.component';
import { WarehousesComponent } from 'src/app/masters/warehouses/warehouses.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { SalesempComponent } from 'src/app/masters/salesemp/salesemp.component';
import { AddpaytermsComponent } from 'src/app/masters/paymentterms/addpayterms/addpayterms.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { FindbppComponent } from 'src/app/masters/bpproject/findbpp/findbpp.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FindwhseComponent } from '../../warehouses/findwhse/findwhse.component';

@Component({
  selector: 'app-addvendor',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './addvendor.component.html',
  styleUrl: './addvendor.component.scss'
})
export class AddvendorComponent {
  
    buttonConfig =      {
      name: 'Back',
      onclickevent: () => this.back()
    };
     
      fileUrl = DattaConfig.fileUrl;
      types = "approved_vendor";
      title : any = "Add Approved Supplier / Vendor";
      model: any = {status : 'Open',  location_id: null,  currency_id: '',  exchange_rate: '',
      owner:{last_name:'',first_name:''}, 
      items:[{ id: '', item_no: '', quantity:'', unit_price:'',cog_distr_rule: "",
      discount: "",   distr_rule:'' ,    tax_code:'',    total:'',    uom_code:'',remarks:'', cost_center_id:'' }],
    type: 'Purchase'
    };
      loading = false;
      returnUrl: string | undefined;
      //@Output() dataList: any[];
      @Input() itemId: any = { id:'' };
      
      @ViewChild('fileInput') fileInput!: ElementRef;
      @ViewChild('f') ngForm: NgForm;
      country_list: any;
      @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
      state_list : any =[];
      errors: Array<string> =[];
      item_service_type_list :any=[{id:'Item', name:'Item'}, {id:'Service', name:'Service'}, ]
  ;    
      fileExt: string = "JPG, GIF, PNG, PDF";
      maxFiles: number = 5;
      maxSize: number = 5; // 5MB
      editMode: boolean = false;
    accountData: any;
      sales_emp_list: any;
      location_list: any =[];
      items_list  :any = [];
      cost_center_list:any=[];
      uom_group_list :any=[];
      tax_group_list:any=[];
       currency_list: any = []; 
       btnName:any;
    searchIconActive: boolean;
    payment_terms_list: any;
     current_date = new Date();
    id: any;
    contact_person_list: any;
    cost_center_id = 3;
    grandTotal: any;
    item_list: any;
    type_list : any = [
      {id:'Purchase', name : 'For Purchase'},
      // {id:'Sales', name : 'For Sales'},
    ]
      constructor(
        private route: ActivatedRoute,
        private router: Router,
        private modalService : ModalService,
        private apiService : ApiService,
        private parentComponent: WarehousesComponent,
        private toastr: ToastrService,
        private masterService: MasterdataService,
        private mService: NgbModal,
        private warehouseService : WarehouseService,
        public activeModal: NgbActiveModal,
        ) { }
        
      ngOnInit() {
        this.getDropdownData();
         this.model.type = 'Purchase';
        if(this.itemId?.id == "")
          {
            this.title = "Add Approved Supplier / Vendor";
            this.btnName = "Save";
          }
          else {
            this.title = "Edit Approved Supplier / Vendor";
            this.editMode = true;
            this.btnName = "Update";
          
            this.getItemData(this.itemId?.id);
          }
         
       
        this.warehouseService.getLocationList().subscribe(dataList => {
          this.location_list = dataList;
        });
        this.warehouseService.getStateList().subscribe(dataList => {
          this.state_list = dataList;
        });
        this.warehouseService.getSalesempList().subscribe(dataList => {
          this.sales_emp_list = dataList;
        });
      }
      
    addInput(item:any) {
        const allItemsHaveIds = this.model.items.every(item => item.item_no != '');
        if (allItemsHaveIds) {
          this.model.items.push({
            id: '',
            item_no: '',
            quantity: '',
            unit_price: '',
            cog_distr_rule: '',
            discount: '',
            distr_rule: '',
            tax_code: '',
            total: '',
            uom_code: '',
            remarks:''
          });
  
          // Update the grand total
          this.updateGrandTotal();
      }
    }
    checkItemTypes(item: any): void {
       
        if (typeof item === 'string') {
          console.log('item_no is a string');
        }
  
        if (typeof item === 'number') {
          console.log('quantity is a number:',item);
        }
  
        
    }
    
    getUOMName(uom_code: any): string {
      const uom = this.uom_group_list.find(uom => uom.id == uom_code);
      return uom ? uom.name : '';
    }
    getExchangeRate() {
        if (this.model.currency_id && this.model.document_date) {
            this.apiService.post('exchangerate/getExchangerate', {
                currency_id: this.model.currency_id,
                document_date: this.model.document_date
            }).subscribe(
                (res: any) => {
                    if (res && res.data) {
                        this.model.exchange_rate = res.data.rate || 1;
                    } else {
                        this.model.exchange_rate = 1;
                    }
                },
                (error) => {
                    console.error('Error fetching exchange rate', error);
                    this.model.exchange_rate = 1;
                }
            );
        }
    }
    getItemName(item_id: any): string {
      const uom = this.item_list.find(item => item.id === item_id);
      return uom ? uom.name : '';
    }
  
    onInputChange(event: any, index: number, field:string) {
      this.model.items[index][field] = event.target.value;
      
      console.log('items:',this.model.items);
      this.model.items[index].total = this.calculateTotal(this.model.items[index]);
      this.updateGrandTotal();
    }
    getTaxRate(code: any): string {
      const uom = this.tax_group_list.find(item => item.id == code);
      return uom ? uom.rate_percentage : '';
    }
  
    
  
    onchangeTaxcode(value: any, index: number, field:string) {
      console.log('items:',value);
        this.model.items[index]['tax_rate'] = this.getTaxRate(value);
       
      console.log('items:',value);
      this.model.items[index].total = this.calculateTotal(this.model.items[index]);
      this.updateGrandTotal();
    }
  
    calculateTotal(item: any): number {
      const quantity = parseFloat(item.quantity) || 0;
      const unit_price = parseFloat(item.unit_price) || 0;
      const discount = parseFloat(item.discount) || 0;
      const tax_rate = parseFloat(item.tax_rate) || 0;
      let sub_total_amount = (quantity * unit_price);
      const tax_amount =  sub_total_amount * tax_rate / 100;
      item.tax_amount = tax_amount;
      let total_amount = sub_total_amount - discount;
      return total_amount;
    }
  
    updateGrandTotal(): void {
     let sub_total = this.model.items.reduce((sum, item) => {
        const itemTotal = parseFloat(item.total) || 0;
        console.log(`Item total: ${itemTotal}`);
        return sum + itemTotal;
      }, 0);
      console.log( this.model);
  
      let tax_amount = this.model.items.reduce((sum, item) => {
        const taxTotal = parseFloat(item.tax_amount) || 0;
        console.log(`Item total: ${taxTotal}`);
        return sum + taxTotal;
      }, 0);
       
      
      let round_off = parseFloat(this.model.round_off) || 0;
      let discount_percent = parseFloat(this.model.discount_percent) || 0;
      let discount = sub_total * (discount_percent/100);
      let grandTotal = sub_total - discount + tax_amount - round_off;
      this.model.sub_total = this.formatNumber(sub_total);
      this.model.tax = this.formatNumber(tax_amount);
      this.model.discount = this.formatNumber(discount);
      this.model.total = this.formatNumber(grandTotal);
    }
  
    setNumberFormat(value: any, key:any): void {
      this.model[key] = this.formatNumber(value);
    }
  
    formatNumber(value: any): string  {
      
      if (value !== null && value !== undefined) {
        return parseFloat(value).toFixed(2);
       // return this.decimalPipe.transform(value, '1.2-2'); // Formats the number to 2 decimal places
      }
      return '';
    }
    
  
      addOneMonth(date: Date): string {
        const d = new Date(date);
        d.setMonth(d.getMonth() + 1);
    
        // Handle year increment if month addition crosses year boundary
        if (d.getMonth() !== (date.getMonth() + 1) % 12) {
          d.setDate(0);
        }
    
        return d.toISOString().slice(0, 10);
      }
      // checkboxChanged(){
      //   var it = this.getSelectedItems()
      //   console.log(it);
      // }
    
      // isAtLeastOneSelected(): boolean {
      //   return Object.values(this.model.item_listed).some(value => value === true);
      // }
      
      // // To get all selected items in an array
      // getSelectedItems(): string[] {
      //   return Object.keys(this.model.item_listed).filter(key => this.model.item_listed[key] === true);
      // }
      send() {    this.ngForm.onSubmit(undefined); }
      saveFormsubmit(f:NgForm) {
        
        let dataModel = this.model;
              console.log("dataModel:",dataModel)
              let itemId = dataModel.id;
               
            
          if(itemId == "" || itemId == undefined)
            {
              this.saveItem(dataModel);
            }
            else 
            {
               
              this.updateItem(dataModel);
            }
             
            
     }
     
     getNextItem()
     {
      this.apiService.get('approvedvendor/getNextItem')
               .subscribe(
                   data => {
                    this.model.enquiry_no = data.data;
                   }
                  );
     }
     
     getItemData(item_id: any)
     {
        this.apiService.get('approvedvendor/'+item_id)
               .subscribe(
                   data => {
                    this.model = data.data;
                     if (!this.model.type) {
              this.model.type = 'Purchase';
            }
                    this.model.sub_total = this.formatNumber(this.model.sub_total);
                    this.model.discount = this.formatNumber(this.model.discount);
                    this.model.tax = this.formatNumber(this.model.tax);
                    this.model.round_off = this.formatNumber(this.model.round_off);
                    this.model.total = this.formatNumber(this.model.total);
                    this.model.items.push({ id: '', item_no: '', quantity:'', unit_price:'',cog_distr_rule: "",
                    discount: 0.00,   distr_rule:'' ,    tax_code:'',    total:'',    uom_code:'',remarks:'', cost_center_id:'' });
                   }
                  );
      }
    
     getDropdownData()
     {
        this.apiService.get('approvedvendor/getDropdownData')
               .subscribe(
                   data => {
                     //  console.log(data.message);
                      var dataList = data.data;
                      this.sales_emp_list = dataList?.sales_emp_list;
                      this.payment_terms_list = dataList?.payment_terms_list;
                       this.uom_group_list =  dataList?.uom_group_list;
                      this.location_list = dataList?.location_list; 
                    this.cost_center_list = dataList?.cost_center_list;
                    this.item_list =dataList?.item_list;
                    this.tax_group_list =dataList?.tax_group_list;
                    this.currency_list = dataList?.currency_list || [];
                   //  console.log('this.country_list:'+JSON.stringify(this.country_list));
                   });
     }
    
     selectCountry(country_id: any){
       
      for (var i = 0; i < this.country_list.length; i++)
        {
          if (this.country_list[i].id == country_id) {
            this.state_list = this.country_list[i]?.state_list;
             
          }
        }
    }
    
    saveItem(model: any){
      
      this.apiService.post('approvedvendor/add', model)
      .subscribe(
          data => {
            if(data.status == "success")
            {    
              this.toastr.success(data.message, 'Success');
              this.masterService.setDataList(data.data);
             // this.back();
             
              this.modalService.close();
             //  this.activeModal.close();
            }
            else{
              this.toastr.success(data.message, 'Error');
            }
          });
       
     }
    
     updateItem(model: any){
       
      let itemId = model.id;
      this.apiService.post('approvedvendor/update/'+itemId, model)
      .subscribe(
          data => {
            if(data.status == "success")
            {    
              this.toastr.success(data.message, 'Success');
              this.masterService.setDataList(data.data);
              //this.back();
              this.modalService.close();
             // this.activeModal.close();
            }else{
              this.toastr.success(data.message, 'Error');
            }
          });
     }
      
     toggleSearchIcon(active: boolean) {
      this.searchIconActive = active;
    }
  
    toggleLock(event: any, item:any) {
      item = event.target.checked; // Update item.is_locked with the new checkbox value
    }
    
     openAddModal(type:string, index:any=''):void{
      let modalOptions: NgbModalOptions = {
        // backdrop: 'static',
          keyboard: false,
          size:'lg'
        };
        let  modalRef :any;
        if(type =="vendor")
          {
            const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
            modalRef.componentInstance.modalRef = modalRef;
            modalRef.componentInstance.partner_type = "supplier_vendor";
            modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
              // Check if warehouse with the same id already exists in selected_whse
              //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
              this.model.party = item;
              this.model.party_id = item.id ;
              this.model.party_name = item.name ;
                if (item.currency_id) {
            this.model.currency_id = item.currency_id;
           
            // if (this.model.document_date) {
            //     this.getExchangeRate();
            // }
        }
             // this.contact_person_list = item.contactPersons;
             // console.log('contact_person_list:', this.contact_person_list);
             this.setDefaultContactPerson();
              modalRef.close();
            });
          }
          else if(type =="payment_terms")
          {
            const modalRef = this.mService.open(AddpaytermsComponent, modalOptions);
            modalRef.componentInstance.modalRef = modalRef;
          }
          else if(type =="location")
            {
              const modalRef = this.mService.open(LocationComponent, modalOptions);
              modalRef.componentInstance.modalRef = modalRef;
            }
            else if(type =="warehouse")
              {
                const modalRef = this.mService.open(FindwhseComponent, modalOptions);
               
                modalRef.componentInstance.modalRef = modalRef;
                modalRef.componentInstance.selectedWarehouse.subscribe((warehouse: any) => {
                
                    this.model.items[index].warehouses = warehouse;
                    this.model.items[index].warehouse_id = warehouse.id;
                  // Optionally, close the modal or perform any other actions
                  modalRef.close();
                });
              }
            
          else if(type =="owner")
          {
            const modalRef = this.mService.open(FindempComponent, modalOptions);
            modalRef.componentInstance.modalRef = modalRef;
            modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
              // Check if warehouse with the same id already exists in selected_whse
              //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
              this.model.owner = item;
              this.model.owner_id = item.id ;
             // this.model.owner.name = item.last_name+' '+item.first_name;
              modalRef.close();
            });
          }
          
          else if(type =="checked_by")
            {
              const modalRef = this.mService.open(FindempComponent, modalOptions);
              modalRef.componentInstance.modalRef = modalRef;
              modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
                // Check if warehouse with the same id already exists in selected_whse
                //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
                this.model.checkedBy = item;
                this.model.checked_by = item.id ;
               // this.model.owner.name = item.last_name+' '+item.first_name;
                modalRef.close();
              });
            }
            else if(type =="prefered_by")
              {
                const modalRef = this.mService.open(FindempComponent, modalOptions);
                modalRef.componentInstance.modalRef = modalRef;
                modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
                  // Check if warehouse with the same id already exists in selected_whse
                  //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
                  this.model.preferedBy = item;
                  this.model.prefered_by = item.id ;
                 // this.model.owner.name = item.last_name+' '+item.first_name;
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
            else if(type =="sales_emp")
              {
                 modalOptions = {
                  // backdrop: 'static',
                    keyboard: false,
                    size:'xl'
                  };
                modalRef = this.mService.open(SalesempComponent, modalOptions);
              }
          else if(type =="items")
          {
            modalOptions = {
              // backdrop: 'static',
                keyboard: false,
                size:'lg'
              };
            modalRef = this.mService.open(FinditemComponent, modalOptions);
            modalRef.componentInstance.item_listed = 3; //purchase item
            modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
              // Check if warehouse with the same id already exists in selected_whse
              //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
              this.model.items[index].item_no = item.item_no;
              this.model.items[index].item_id = item.id;
              this.model.items[index].item_name = item.name;
            //  this.model.items[index].quantity = 1;
              this.model.items[index].uom_code = item.uom_group_id;
              this.model.items[index].rate = item.unit_price;
              this.model.items[index].tax_code = item.p_tax_group_id;
             // this.model.items[index].discount = 0.00;
              //this.model.items[index].item_no = item.item_no;
            //  this.model.items[index].total = this.calculateTotal(this.model.items[index]);
              
            //  this.updateGrandTotal();
              this.addInput('');
              modalRef.close();
            });
          }
          // else if(type =="emp_status")
          // {
          //   modalRef = this.mService.open(EmpstatusComponent, modalOptions);
          // }
            
        //  modalRef.componentInstance.modalRef = modalRef;
    }
     openAddLocationeModal(): void {
      const modalOptions: NgbModalOptions = {
       // backdrop: 'static',
        keyboard: false
      };
    
      const modalRef = this.mService.open(LocationComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
    }
    openAddStatesModal(country_id:any): void {
      const modalOptions: NgbModalOptions = {
        backdrop: 'static',
        keyboard: false
      };
    
      const modalRef = this.mService.open(StatesComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.country_id = country_id;
    
    }
    setDefaultContactPerson(): void {
      const defaultContact = this.model.vendor.contactPersons.find((person: any) => person.is_default === 1);
      if (defaultContact) {
        this.model.contact_person_id = defaultContact.id;
      }
    }
    back(){
      this.router.navigateByUrl('masters/approved-vendor');
    }
    }
    