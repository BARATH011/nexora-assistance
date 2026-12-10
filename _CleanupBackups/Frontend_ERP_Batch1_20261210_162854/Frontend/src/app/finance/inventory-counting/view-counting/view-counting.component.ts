import { DecimalPipe } from '@angular/common';
import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, NgForm, NgModel } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { AlertService } from 'src/app/_services/alert.service';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { TabService } from 'src/app/_services/tab.service';
import { UomConversionService } from 'src/app/_services/uom-conversion.service';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { FindwhseComponent } from 'src/app/masters/warehouses/findwhse/findwhse.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { v4 as uuidv4 } from 'uuid';
import { ViewjournalComponent } from '../../journal-entry/viewjournal/viewjournal.component';
@Component({
  selector: 'app-view-counting',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './view-counting.component.html',
  styleUrl: './view-counting.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class ViewCountingComponent {
   inventoryCountingForm: FormGroup;
    model: any = {
      count_date: '',
      time: '',
      document_no: '',
      status: 'Open',
      reference: '',
      remarks: '',
      items: [{
        item_no: '',
        item_description: '',
        warehouse: '',
        in_whse_qty: 0,
        quantity: 0,
          difference_qty: 0
      }]
    };
    
    searchIconActive: boolean;
    loading = false;
    btnName: any = "Ok";
    @Input() modelType: any = 'Card';
    @Output() selectedInventoryCounting: EventEmitter<any> = new EventEmitter<any>();
    @Input() document_id :any ='';
    editMode: boolean;
    buttonConfig = {
      name: 'Back',
      onclickevent: () => this.back()
    };
    iconButtonConfig = [
      {
        name: 'Back',
        onclickevent: () => this.back()
      }
    ];
    id: string;
    formChanged: boolean;
    current_date = new Date();
    @ViewChild('f') ngForm: NgForm;
    
    // Dropdown data
    statusList = ['Open', 'Completed', 'Cancelled'];
    warehouseList: any[] = [];
    itemList: any[] = [];
    
    @Input('itemId') itemId!: number;
    @Input('tabId') tabId!: number;
    @Input('tabFlg') tabFlg!: number;
    @Input('title') title!: string;
    @Input('menuId') menuId!: number;
      @Input() state: any;
  
    minDate: string = new Date().toISOString().split('T')[0];
  
    constructor(
      private fb: FormBuilder,
      private mService: NgbModal,
      private apiService: ApiService,
      private modalService: ModalService,
      public activeModal: NgbActiveModal,
      private toastr: ToastrService,
      private router: Router,
      private route: ActivatedRoute,
       private uomService: UomConversionService,
      private tabService: TabService,
      private alertService: AlertService,
    ) { 
       this.uomService.initialize();
     }
  
    ngOnInit() {
      this.route.params.subscribe(params => {
        if (Object.keys(params).length === 0) {
          this.id = '';
        } else {
          this.id = params['id'] || '';
        }
        this.formChanged = false;
        this.getDropdownData();
        
        if (this.document_id == "") {
          this.btnName = "Save";
            this.title = "View Inventory Counting";
          this.getNextDocumentNo();
          let count_date = this.current_date.toISOString().slice(0, 10);
          this.model.count_date = count_date;
          this.model.time = this.getCurrentTime();
        } else {
            this.title = "View Inventory Counting";
          this.editMode = true;
          this.btnName = "Update";
          this.getItemData(this.document_id);
        }
      });
    }
  
    getCurrentTime(): string {
      const now = new Date();
      return now.toTimeString().slice(0, 8); // Returns HH:MM:SS
    }
  
    toggleSearchIcon(active: boolean) {
      this.searchIconActive = active;
    }
  
    openAddModal(type: string, index: any = ''): void {
      let modalOptions: NgbModalOptions = {
        keyboard: false,
        size: 'lg'
      };
      let modalRef: any;
      
     if (type == "items") {
         modalOptions = {
           // backdrop: 'static',
           keyboard: false,
           size: 'lg'
         };
         modalRef = this.mService.open(FinditemComponent, modalOptions);
         modalRef.componentInstance.item_listed = 3; //purchase item
         modalRef.componentInstance.method = "multipleSelect";
         modalRef.componentInstance.selectedWarehouse.subscribe((selectedFilteredItems: any) => {
   
   
   
   
           let close_flg = 0;
   
           let allItemsAdded = true; 
   
           selectedFilteredItems.forEach((item) => {
             const itemExists = this.model.items.some(existingItem => existingItem.item_id === item.id);
             let uom_code_id = item.p_uom_name;
   
             if (uom_code_id == '' || uom_code_id == null) {
               uom_code_id = item.uom_group_id;
             }
             let converted_uom_id = item.uom_group_id;
             let quantity = 1;
             let converted_qty = 1;
             if (converted_uom_id != uom_code_id)
               converted_qty = this.uomService.convertToBase(quantity, uom_code_id, converted_uom_id);
   
             //if (!itemExists) {
             // Push the item if it does not already exist
             let unique_id = uuidv4();
   
          const item_new = {
             unique_id: uuidv4(),
             item_no: item.item_no,
             item_id: item.item_id,
             item_description: item.name, 
             item_name: item.name, 
             warehouse: item.warehouse_name, 
             warehouse_id: item.warehouse_id,
             in_whse_qty: item.stock_available || 0,
            quantity: 0, 
             unit_price: item.item_cost || item.unit_price || 0,
             total: (item.stock_available || 1) * (item.item_cost || item.unit_price || 0),
             account: item.accounts?.account_no, 
             account_id: item.accounts?.ca_account_id,
             uom_code: uom_code_id,
             converted_uom_id: item.uom_group_id,
             inventory_account_id: item.inventory_account_id,
             discount: 0.00,
             remarks: '',
             // quantity: 1, 
             // converted_qty: 1 
           };
             item_new['tax_amount'] = this.modalService.calculateTaxTotal(item_new);
             // item_new['total'] = this.calculateTotal(item_new);
             this.model.items = this.model.items.filter(existingItem => existingItem.item_id && existingItem.item_id !== '');
   
             this.model.items.push(item_new);
   
             const batchserialno_setup: any = {};
             batchserialno_setup.unique_id = unique_id;
             batchserialno_setup.doc_no = "PD " + this.model.receipt_no;
             batchserialno_setup.item_no = item.item_no;
             batchserialno_setup.item_name = item.name;
             batchserialno_setup.unit_price = item.unit_price;
             batchserialno_setup.warehouse_code = item?.warehouse?.warehouse_code;
             batchserialno_setup.warehouse_name = item?.warehouse?.warehouse_name;
             batchserialno_setup.total_needed = 1;
             batchserialno_setup.total_created = '';
             batchserialno_setup.remaining_created = 1;
             batchserialno_setup.createdBatches = []
   
             if (item.manage_itemby_id == 2) {
   
               this.model.items[index].serialno_setup = batchserialno_setup;
             }
             else if (item.manage_itemby_id == 3) {
               this.model.items[index].batches_setup = batchserialno_setup;
             }
   
             close_flg = 1;
             // } else {
             //   this.alertService.showAlert("Warning!", `Item No ${item.item_no}, Item name ${item.name} already exists.`, "warning");
             //   allItemsAdded = false; // Set flag to false if any item already exists
             // }
           });
   
           
           if (close_flg === 1 && allItemsAdded) {
             this.addInput('');
             
           }
   
           modalRef.close();
         });
       }
      else if (type == "warehouse") {
          modalOptions = {
            // backdrop: 'static',
            keyboard: false,
            size: 'lg'
          };
          modalRef = this.mService.open(FindwhseComponent, modalOptions);
          modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
         
            this.model.items[index].warehouse = item.warehouse_code + " - " + item.warehouse_name;
            this.model.items[index].warehouse_name = item.warehouse_code + " - " + item.warehouse_name;
            this.model.items[index].warehouse_code = item.warehouse_code;
            this.model.items[index].warehouse_id = item.id;
            modalRef.close();
          });
        }
    }
  
    closeModal() {
      this.activeModal.close();
    }
  
  getItemData(item_id: any) {
  this.apiService.get('inventory-counting/' + item_id)
    .subscribe(
      data => {
        this.model = data.data;
        
        if (this.model.items) {
          this.model.items.forEach(item => {
            if (item.difference_qty === undefined || item.difference_qty === null) {
              const inWhseQty = parseFloat(item.in_whse_qty) || 0;
              const quantity = parseFloat(item.quantity) || 0;
              item.difference_qty = quantity - inWhseQty;
            }
          });
        }
      }
    );
}
    back() {
      this.tabService.back('finance/inventory-counting', this.tabId);
    }
  
    getNextDocumentNo() {
      this.apiService.get('inventory-counting/getNextDocumentNo')
        .subscribe(
          data => {
            // this.model.document_no = data.data;
                 this.model.document_no = typeof data.data === 'number' ? data.data.toString() : data.data;
            this.model.reference = "INV-COUNT-" + data.data;
          }
        );
    }
  
    addInput(item: any) {
      const allItemsHaveIds = this.model.items.every(item => item.item_no != '');
      if (allItemsHaveIds) {
        this.model.items.push({
          item_no: '',
          item_description: '',
          warehouse: '',
          in_whse_qty: 0,
          quantity: 0
        });
      }
    }
  
    onInputChange(event: any, index: number, field: string) {
      let val = event.target.value;
      this.model.items[index][field] = val;
    }
  
    send() { this.ngForm.onSubmit(undefined); }
  
    saveFormsubmit(f: NgForm) {
      // Validate required fields
      if (!this.model.count_date || !this.model.document_no) {
        this.alertService.showAlert("Required Fields", "Please fill in Count Date and Document No.");
        return;
      }
  
      // Validate items
      const validItems = this.model.items.filter(item => 
        item.item_no && item.warehouse
      );
      
      if (validItems.length === 0) {
        this.alertService.showAlert("Items", "Please add at least one valid item.");
        return;
      }
  
      let dataModel = this.model;
      console.log("dataModel:", dataModel);
      
      if (this.editMode) {
        this.updateItem(dataModel);
      } else {
        this.saveItem(dataModel);
      }
    }
  
    saveItem(model: any) {
      this.apiService.post('inventory-counting/add', model)
        .subscribe(
          data => {
            if (data.status == "success") {
              this.toastr.success(data.message, 'Success');
              if (this.modelType == "Card")
                this.back();
              else {
                this.selectedInventoryCounting.emit('');
                this.activeModal.close();
              }
            } else {
              this.toastr.error(data.message, 'Error');
            }
          });
    }
  
    updateItem(model: any) {
      let itemId = model.id;
      this.apiService.post('inventory-counting/update/' + itemId, model)
        .subscribe(
          data => {
            if (data.status == "success") {
              this.toastr.success(data.message, 'Success');
              this.back();
            } else {
              this.toastr.error(data.message, 'Error');
            }
          });
    }

    viewJournal(journal_id: any) {
    const modalOptions = {
        keyboard: false,
        size: 'xl'
    };
    const modalRef = this.mService.open(ViewjournalComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = journal_id;
}

  
    getDropdownData() {
      this.apiService.get('common/getDropdownData')
        .subscribe(
          data => {
            var dataList = data.data;
            this.warehouseList = dataList?.warehouse_list || [];
            this.itemList = dataList?.item_list || [];
          });
    }
  
    onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
      const inputElement = event.target as HTMLInputElement;
  
      if (event.key === 'Tab' && inputElement.value.trim() === '') {
        event.preventDefault();  
        this.openAddModal(modelType, index);
      }
    }
  
    validateFutureDate(dateModel: NgModel) {
      if (dateModel.value) {
        const selectedDate = new Date(dateModel.value);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
  
        if (selectedDate < today) {
          dateModel.control.setErrors({ pastDate: true });
        } else {
          dateModel.control.setErrors(null);
        }
      }
    }
}
 

