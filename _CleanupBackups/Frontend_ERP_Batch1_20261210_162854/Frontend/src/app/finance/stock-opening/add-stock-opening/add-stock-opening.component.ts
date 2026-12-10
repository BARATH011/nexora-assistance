// import { Component, ElementRef, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
// import { FormBuilder, FormGroup, FormArray, NgForm, NgModel } from '@angular/forms';
// import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
// import { ApiService } from 'src/app/_services/api.service';
// import { ToastrService } from 'ngx-toastr';
// import { AlertService } from 'src/app/_services/alert.service';
// import { TabService } from 'src/app/_services/tab.service';
// import { ActivatedRoute, Router } from '@angular/router';
// import { SharedModule } from 'src/app/theme/shared/shared.module';
// import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
// import { SalesempComponent } from 'src/app/masters/salesemp/salesemp.component';
// import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
// import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
// import { ModalService } from 'src/app/_services/modal.service';
// import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
// import { FindwhseComponent } from 'src/app/masters/warehouses/findwhse/findwhse.component';
// import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
// import { UomConversionService } from 'src/app/_services/uom-conversion.service';
// import { v4 as uuidv4 } from 'uuid';
// import { ViewjournalComponent } from '../../journal-entry/viewjournal/viewjournal.component';
// import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
// import { DecimalPipe } from '@angular/common';

// import * as XLSX from 'xlsx';


// @Component({
//   selector: 'app-add-stock-opening',
//   standalone: true,
//   imports: [SharedModule],
//   templateUrl: './add-stock-opening.component.html',
//   styleUrls: ['./add-stock-opening.component.scss'],
//   providers: [DecimalPipe,NumberFormatPipe]
// })
// export class AddStockOpeningComponent implements OnInit {
//   stockOpeningForm: FormGroup;
//   model: any = {
//     posting_date: '',
//     document_date: '',
//     document_no: '',
//     ref_no: '',
//     price_source: 'Item Cost',
//     remarks: '',
//     journal_remark: '',
//     items: [{
//       id: '',
//       item_id: '',
//       item_no: '',
//       item_description: '',
//       warehouse: '',
//       opening_balance: 0,
//       unit_price: 0,
//       total: 0,
//       account: ''
//     }]
//   };

//   searchIconActive: boolean;
//   loading = false;
//   btnName: any = "Ok";
//   @Input() modelType: any = 'Card';
//   @Output() selectedStockOpening: EventEmitter<any> = new EventEmitter<any>();
// @ViewChild('fileInput') fileInput: ElementRef;
//   editMode: boolean;
//   buttonConfig = {
//     name: 'Back',
//     onclickevent: () => this.back()
//   };
//   iconButtonConfig = [
//     {
//       name: 'Back',
//       onclickevent: () => this.back()
//     }
//   ];
//   id: string;
//   formChanged: boolean;
//   current_date = new Date();
//   @ViewChild('f') ngForm: NgForm;

//   // Dropdown data
//   priceSources = ['Item Cost', 'Last Purchase Price', 'Standard Price', 'Moving Average'];
//   warehouseList: any[] = [];
//   itemList: any[] = [];
//   accountList: any[] = [];

//   @Input('itemId') itemId!: number;
//   @Input('tabId') tabId!: number;
//   @Input('tabFlg') tabFlg!: number;
//   @Input('title') title!: string;
//   @Input('menuId') menuId!: number;
//   @Input() state: any;
//   minDate: string = new Date().toISOString().split('T')[0];

//   constructor(
//     private fb: FormBuilder,
//     private mService: NgbModal,
//     private apiService: ApiService,
//     private modalService: ModalService,
//     public activeModal: NgbActiveModal,
//     private toastr: ToastrService,
//     private router: Router,
//     private uomService: UomConversionService,
//     private route: ActivatedRoute,
//     private tabService: TabService,
//     private alertService: AlertService,
//   ) {
//     this.uomService.initialize();
//   }

//   ngOnInit() {
//     this.route.params.subscribe(params => {
//       if (Object.keys(params).length === 0) {
//         this.id = '';
//       } else {
//         this.id = params['id'] || '';
//       }
//       this.formChanged = false;
//       this.getDropdownData();

//       if (this.id == "") {
//         this.btnName = "Save";
//         this.getNextDocumentNo();
//         let posting_date = this.current_date.toISOString().slice(0, 10);
//         this.model.posting_date = posting_date;
//         this.model.document_date = posting_date;
//       } else {
//         this.editMode = true;
//         this.btnName = "Update";
//         this.getItemData(this.id);
//       }
//     });
//   }

//   toggleSearchIcon(active: boolean) {
//     this.searchIconActive = active;
//   }

//   openAddModal(type: string, index: any = ''): void {
//     let modalOptions: NgbModalOptions = {
//       // backdrop: 'static',
//       keyboard: false,
//       size: 'lg'
//     };
//     let modalRef: any;
//     if (type == "customer") {
//       const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
//       modalRef.componentInstance.modalRef = modalRef;
//       modalRef.componentInstance.partner_type = "Customer";
//       modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
//         // Check if warehouse with the same id already exists in selected_whse
//         //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
//         this.model.customer = item;
//         this.model.customer_id = item.id;
//         this.model.name = item.name;
//         this.model.payment_term_id = item.payment_terms_id;
//         this.model.currency_id = item.currency_id;

//         modalRef.close();
//       });
//     }

//     else if (type == "owner") {
//       const modalRef = this.mService.open(FindempComponent, modalOptions);
//       modalRef.componentInstance.modalRef = modalRef;
//       modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
//         // Check if warehouse with the same id already exists in selected_whse
//         //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
//         this.model.owner = item;
//         this.model.owner_id = item.id;
//         // this.model.owner.name = item.last_name+' '+item.first_name;
//         modalRef.close();
//       });
//     }




//     else if (type == "sales_emp") {
//       modalOptions = {
//         // backdrop: 'static',
//         keyboard: false,
//         size: 'xl'
//       };
//       modalRef = this.mService.open(SalesempComponent, modalOptions);
//     }
//     else if (type == "items") {
//       modalOptions = {
//         // backdrop: 'static',
//         keyboard: false,
//         size: 'lg'
//       };
//       modalRef = this.mService.open(FinditemComponent, modalOptions);
//       // modalRef.componentInstance.item_listed = 3; //purchase item
//       modalRef.componentInstance.type = "Item_Group_Exclude";
//       modalRef.componentInstance.method = "multipleSelect";
//       modalRef.componentInstance.selectedWarehouse.subscribe((selectedFilteredItems: any) => {




//         let close_flg = 0;

//         let allItemsAdded = true; // Flag to track if all items are added

//         selectedFilteredItems.forEach((item) => {
//           const itemExists = this.model.items.some(existingItem => existingItem.item_id === item.id);
//           let uom_code_id = item.p_uom_name;

//           if (uom_code_id == '' || uom_code_id == null) {
//             uom_code_id = item.uom_group_id;
//           }
//           let converted_uom_id = item.uom_group_id;
//           let quantity = 1;
//           let converted_qty = 1;
//           if (converted_uom_id != uom_code_id)
//             converted_qty = this.uomService.convertToBase(quantity, uom_code_id, converted_uom_id);

//           //if (!itemExists) {
//           // Push the item if it does not already exist
//           let unique_id = uuidv4();

//           const item_new = {
//             unique_id: uuidv4(),
//             item_no: item.item_no,
//             item_id: item.item_id,
//             item_description: item.name,
//             item_name: item.name,
//             warehouse: item.warehouse_name,
//             warehouse_id: item.warehouse_id,
//             stock_available: item.stock_available || 0,
//             // opening_balance: item.stock_available || 1, 
//             unit_price: item.item_cost || item.unit_price || 0,
//             // total: (item.stock_available || 1) * (item.item_cost || item.unit_price || 0),
//             total: (item.opening_balance ||0)* (item.item_cost || item.unit_price || 0),
//             account: item.accounts?.account_no,
//             account_id: item.accounts?.ca_account_id,
//             uom_code: uom_code_id,
//             converted_uom_id: item.uom_group_id,
//             inventory_account_id: item.accounts?.account_id,
//             inventory_increase_account_id: item?.inventory_increase_account_id,
//             discount: 0.00,
//             remarks: '',
//             // quantity: 1, 
//             // converted_qty: 1 
//           };
//           item_new['tax_amount'] = this.modalService.calculateTaxTotal(item_new);
//           // item_new['total'] = this.calculateTotal(item_new);
//           this.model.items = this.model.items.filter(existingItem => existingItem.item_id && existingItem.item_id !== '');

//           this.model.items.push(item_new);

//           const batchserialno_setup: any = {};
//           batchserialno_setup.unique_id = unique_id;
//           batchserialno_setup.doc_no = "PD " + this.model.receipt_no;
//           batchserialno_setup.item_no = item.item_no;
//           batchserialno_setup.item_name = item.name;
//           batchserialno_setup.unit_price = item.unit_price;
//           batchserialno_setup.warehouse_code = item?.warehouse?.warehouse_code;
//           batchserialno_setup.warehouse_name = item?.warehouse?.warehouse_name;
//           batchserialno_setup.total_needed = 1;
//           batchserialno_setup.total_created = '';
//           batchserialno_setup.remaining_created = 1;
//           batchserialno_setup.createdBatches = []

//           if (item.manage_itemby_id == 2) {

//             this.model.items[index].serialno_setup = batchserialno_setup;
//           }
//           else if (item.manage_itemby_id == 3) {
//             this.model.items[index].batches_setup = batchserialno_setup;
//           }

//           close_flg = 1;
//           // } else {
//           //   this.alertService.showAlert("Warning!", `Item No ${item.item_no}, Item name ${item.name} already exists.`, "warning");
//           //   allItemsAdded = false; // Set flag to false if any item already exists
//           // }
//         });


//         if (close_flg === 1 && allItemsAdded) {
//           this.addInput('');

//         }

//         modalRef.close();
//       });
//     }


//     else if (type == "freight_charges") {
//       console.log("this.model.freight_charges:", this.model.freight_charges)
//       modalRef = this.mService.open(FreightChargesComponent, modalOptions);
//       modalRef.componentInstance.freight_charges = this.model.freight_charges || [];
//       modalRef.componentInstance.module_type = 'sales';
//       modalRef.componentInstance.freightCharges.subscribe((item: any) => {
//         console.log('freight charges:', item);

//         this.model.freight_charges = item.freight_charges;
//         let freight_tax_amount = item.freight_tax_amount;
//         let freight_amount = item.freight_amount;
//         this.model.freight_tax_amount = freight_tax_amount;
//         // this.model.freight = this.formatNumber(freight_amount);
//         // this.updateGrandTotal();
//       });
//     }

//     else if (type == "accounts") {
//       modalOptions = {
//         keyboard: false,
//         size: 'lg'
//       };
//       modalRef = this.mService.open(FindcaComponent, modalOptions);
//       modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {

//         this.model.items[index].account = item.account_no;
//         this.model.items[index].account_id = item.id;
//         // this.model.items[index].name = item.account_name; 

//         modalRef.close();
//       });
//     }

//     else if (type == "warehouse") {
//       modalOptions = {
//         // backdrop: 'static',
//         keyboard: false,
//         size: 'lg'
//       };
//       modalRef = this.mService.open(FindwhseComponent, modalOptions);
//       modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {

//         this.model.items[index].warehouse = item.warehouse_code + " - " + item.warehouse_name;
//         this.model.items[index].warehouse_name = item.warehouse_code + " - " + item.warehouse_name;
//         this.model.items[index].warehouse_code = item.warehouse_code;
//         this.model.items[index].warehouse_id = item.id;
//         modalRef.close();
//       });
//     }
//     //  modalRef.componentInstance.modalRef = modalRef;
//   }
//   closeModal() {
//     this.activeModal.close();
//   }

//   getItemData(item_id: any) {
//     this.apiService.get('stock-opening/' + item_id)
//       .subscribe(
//         data => {
//           this.model = data.data;
//         }
//       );
//   }

//   back() {
//     this.tabService.back('inventory/stock-opening', this.tabId);
//   }

//   getNextDocumentNo() {
//     this.apiService.get('stock-opening/getNextDocumentNo')
//       .subscribe(
//         data => {
//           // this.model.document_no = data.data;
//           this.model.document_no = typeof data.data === 'number' ? data.data.toString() : data.data;
//           this.model.ref_no = "STK-OP-" + data.data;
//         }
//       );
//   }

//   addInput(item: any) {
//     const allItemsHaveIds = this.model.items.every(item => item.item_no != '');
//     if (allItemsHaveIds) {
//       this.model.items.push({
//         item_id: '',
//         item_no: '',
//         item_description: '',
//         warehouse: '',
//         opening_balance: 0,
//         unit_price: 0,
//         total: 0,
//         account: ''
//       });
//     }
//   }

//   onInputChange(event: any, index: number, field: string) {
//     let val = event.target.value;
//     this.model.items[index][field] = val;

//     if (field === "opening_balance" || field === "unit_price") {
//       this.calculateTotal(index);
//     }
//   }

//   calculateTotal(index: number) {
//     const quantity = parseFloat(this.model.items[index].opening_balance) || 0;
//     const unitPrice = parseFloat(this.model.items[index].unit_price) || 0;
//     this.model.items[index].total = quantity * unitPrice;
//   }

//   send() { this.ngForm.onSubmit(undefined); }

//   saveFormsubmit(f: NgForm) {
//     // Validate required fields
//     if (!this.model.posting_date || !this.model.document_date || !this.model.document_no) {
//       this.alertService.showAlert("Required Fields", "Please fill in all required fields.");
//       return;
//     }

//     // Validate items
//     const validItems = this.model.items.filter(item =>
//       item.item_no && item.warehouse && item.opening_balance > 0
//     );

//     if (validItems.length === 0) {
//       this.alertService.showAlert("Items", "Please add at least one valid item with opening balance.");
//       return;
//     }

//     let dataModel = this.model;
//     console.log("dataModel:", dataModel);

//     if (this.editMode) {
//       this.updateItem(dataModel);
//     } else {
//       this.saveItem(dataModel);
//     }
//   }

//   saveItem(model: any) {
//     this.apiService.post('stock-opening/add', model)
//       .subscribe(
//         data => {
//           if (data.status == "success") {
//             this.toastr.success(data.message, 'Success');
//             if (this.modelType == "Card")
//               this.back();
//             else {
//               this.selectedStockOpening.emit('');
//               this.activeModal.close();
//             }
//           } else {
//             this.toastr.error(data.message, 'Error');
//           }
//         });
//   }

//   updateItem(model: any) {
//     let itemId = model.id;
//     this.apiService.post('stock-opening/update/' + itemId, model)
//       .subscribe(
//         data => {
//           if (data.status == "success") {
//             this.toastr.success(data.message, 'Success');
//             this.back();
//           } else {
//             this.toastr.error(data.message, 'Error');
//           }
//         });
//   }

//   getDropdownData() {
//     this.apiService.get('common/getDropdownData')
//       .subscribe(
//         data => {
//           var dataList = data.data;
//           this.warehouseList = dataList?.warehouse_list || [];
//           this.itemList = dataList?.item_list || [];
//           this.accountList = dataList?.account_list || [];
//         });
//   }

//   onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
//     const inputElement = event.target as HTMLInputElement;

//     if (event.key === 'Tab' && inputElement.value.trim() === '') {
//       event.preventDefault();
//       this.openAddModal(modelType, index);
//     }
//   }

//   validateFutureDate(dateModel: NgModel) {
//     if (dateModel.value) {
//       const selectedDate = new Date(dateModel.value);
//       const today = new Date();
//       today.setHours(0, 0, 0, 0);

//       if (selectedDate < today) {
//         dateModel.control.setErrors({ pastDate: true });
//       } else {
//         dateModel.control.setErrors(null);
//       }
//     }
//   }

//     viewJournal(journal_id: any) {
//       const modalOptions = {
//         // backdrop: 'static',
//         keyboard: false,
//         size: 'xl'
//       };
//       const modalRef = this.mService.open(ViewjournalComponent, modalOptions);
//       modalRef.componentInstance.modalRef = modalRef;
//       modalRef.componentInstance.document_id = journal_id;
//     }

//     //////////Excel Upload//////////////////
//     uploadItems() {
//   this.fileInput.nativeElement.click();
// }

// onFileSelected(event: any) {
//   const file = event.target.files[0];
//   if (file) {
//     this.readExcelFile(file);
//   }
//   // Reset file input
//   event.target.value = '';
// }

// readExcelFile(file: File) {
//   const reader = new FileReader();
  
//   reader.onload = (e: any) => {
//     try {
//       const data = new Uint8Array(e.target.result);
//       const workbook = XLSX.read(data, { type: 'array' });
      
//       // Get first worksheet
//       const firstSheetName = workbook.SheetNames[0];
//       const worksheet = workbook.Sheets[firstSheetName];
      
//       // Convert to JSON
//       const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      
//       // Process the data
//       this.processExcelData(jsonData);
      
//     } catch (error) {
//       console.error('Error reading Excel file:', error);
//       this.alertService.showAlert('Error', 'Failed to read Excel file. Please check the file format.');
//     }
//   };
  
//   reader.readAsArrayBuffer(file);
// }


// processExcelData(data: any[]) {
//   if (data.length < 2) {
//     this.alertService.showAlert('Warning', 'Excel file is empty or has no data rows.');
//     return;
//   }
  
//   // Get headers (first row) to validate format
//   const headers = data[0];
  
//   // Expected headers: Item Code, Item Name, Opening Balance, Unit Price, UOM
//   if (headers[0] !== 'Item Code' || headers[1] !== 'Item Name' || 
//       headers[2] !== 'Opening Balance' || headers[3] !== 'Unit Price' || 
//       headers[4] !== 'UOM') {
//     this.alertService.showAlert('Warning', 'Invalid Excel format. Please use the template with columns: Item Code, Item Name, Opening Balance, Unit Price, UOM');
//     return;
//   }
  
//   // Clear existing items 
//   this.model.items = [];
  
//   // Collect all item codes from Excel
//   const itemCodes: string[] = [];
  
//   for (let i = 1; i < data.length; i++) {
//     const row = data[i];
    
//     // Skip empty rows
//     if (!row || row.length === 0 || !row[0]) continue;
    
//     const itemCode = row[0]?.toString().trim() || '';
//     if (itemCode) {
//       itemCodes.push(itemCode);
//     }
//   }
  
//   if (itemCodes.length === 0) {
//     this.alertService.showAlert('Warning', 'No valid item codes found in Excel file.');
//     return;
//   }
  
//   // Fetch item details from API
//   this.fetchItemDetails(itemCodes, data);
// }

// fetchItemDetails(itemCodes: string[], excelData: any[]) {
//   this.loading = true;
  
//   // Prepare the payload
//   const payload = {
//     itemCodes: itemCodes
//   };
  
//   this.apiService.post('items/getDetailsByItemCodes', payload)
//     .subscribe(
//       (response: any) => {
//         if (response.status === 'success' && response.data) {
//           this.mapExcelDataToModel(excelData, response.data);
//         } else {
//           this.alertService.showAlert('Error', 'Failed to fetch item details.');
//         }
//         this.loading = false;
//       },
//       (error) => {
//         console.error('Error fetching item details:', error);
//         this.alertService.showAlert('Error', 'Failed to fetch item details. Please try again.');
//         this.loading = false;
//       }
//     );
// }

// mapExcelDataToModel(excelData: any[], itemDetailsMap: any[]) {
//   // Create a map for quick lookup by item code
//   const itemMap = new Map();
//   itemDetailsMap.forEach(item => {
//     itemMap.set(item.item_code, item);
//   });
  
//   let successCount = 0;
//   let errorCount = 0;
  
//   // Process each row from Excel
//   for (let i = 1; i < excelData.length; i++) {
//     const row = excelData[i];
    
//     // Skip empty rows
//     if (!row || row.length === 0 || !row[0]) continue;
    
//     try {
//       const itemCode = row[0]?.toString().trim() || '';
//       const itemName = row[1]?.toString().trim() || '';
//       const openingBalance = parseFloat(row[2]) || 0;
//       const unitPrice = parseFloat(row[3]) || 0;
//       const uom = row[4]?.toString().trim() || '';
      
//       // Get item details from the map
//       const itemDetails = itemMap.get(itemCode);
      
//       if (!itemDetails) {
//         console.warn(`Item with code ${itemCode} not found in database`);
//         errorCount++;
//         continue;
//       }
      
//       // Create new item object with all details
//       const newItem = {
//         unique_id: uuidv4(),
//         item_id: itemDetails.id,
//         item_no: itemDetails.item_no || itemCode,
//         item_code: itemDetails.item_code,
//         item_description: itemDetails.name || itemName,
//         item_name: itemDetails.name || itemName,
//         warehouse: this.getWarehouseName(itemDetails.warehouse_id),
//         warehouse_id: itemDetails.warehouse_id,
//         warehouse_code: itemDetails.warehouse_code,
//         stock_available: itemDetails.stock_available || 0,
//         opening_balance: openingBalance,
//         unit_price: unitPrice,
//         total: openingBalance * unitPrice,
//         account: itemDetails.account_no,
//         account_id: itemDetails.ca_account_id,
//         uom_code: uom || itemDetails.p_uom_name || itemDetails.uom_group_id,
//         converted_uom_id: itemDetails.uom_group_id,
//         inventory_account_id: itemDetails.inventory_account_id,
//         inventory_increase_account_id: itemDetails.inventory_increase_account_id,
//         inventory_decrease_account_id: itemDetails.inventory_decrease_account_id,
//         costofgoods_account_id: itemDetails.costofgoods_account_id,
//         revenue_account_id: itemDetails.revenue_account_id,
//         expense_account_id: itemDetails.expense_account_id,
//         return_account_id: itemDetails.return_account_id,
//         item_group_id: itemDetails.item_group_id,
//         group_name: itemDetails.group_name,
//         profit_percent: itemDetails.profit_percent,
//         discount: 0.00,
//         remarks: '',
//         tax_amount: 0 // You can calculate tax if needed
//       };
      
//       // Handle batch/serial tracking
//       if (itemDetails.manage_itemby_id == 2 || itemDetails.manage_itemby_id == 3) {
//         const batchSetup = {
//           unique_id: newItem.unique_id,
//           doc_no: this.model.document_no,
//           item_no: newItem.item_no,
//           item_name: newItem.item_description,
//           unit_price: newItem.unit_price,
//           warehouse_code: this.getWarehouseCode(itemDetails.warehouse_id),
//           warehouse_name: newItem.warehouse,
//           total_needed: newItem.opening_balance,
//           total_created: '',
//           remaining_created: newItem.opening_balance,
//           createdBatches: []
//         };
        
//         if (itemDetails.manage_itemby_id == 2) {
//           newItem['serialno_setup'] = batchSetup;
//         } else if (itemDetails.manage_itemby_id == 3) {
//           newItem['batches_setup'] = batchSetup;
//         }
//       }
      
//       this.model.items.push(newItem);
//       successCount++;
      
//     } catch (error) {
//       console.error(`Error processing row ${i + 1}:`, error);
//       errorCount++;
//     }
//   }
  
//   // Add an empty row for new entries if needed
//   if (this.model.items.length > 0) {
//     this.addInput(null);
//   }
  
//   if (successCount > 0) {
//     this.toastr.success(`${successCount} items uploaded successfully${errorCount > 0 ? `, ${errorCount} items failed` : ''}`, 'Success');
//   } else {
//     this.toastr.error('No items were uploaded successfully', 'Error');
//   }
// }


// getWarehouseName(warehouseId: string): string {
//   if (!warehouseId) return '';
  
//   const warehouse = this.warehouseList.find(w => 
//     w.id?.toString() === warehouseId.toString() || 
//     w.warehouse_id?.toString() === warehouseId.toString()
//   );
  
//   if (warehouse) {
//     const code = warehouse.warehouse_code || warehouse.code || '';
//     const name = warehouse.warehouse_name || warehouse.name || '';
//     return code && name ? `${code} - ${name}` : (code || name || '');
//   }
  
//   return '';
// }

// getWarehouseCode(warehouseId: string): string {
//   if (!warehouseId) return '';
  
//   const warehouse = this.warehouseList.find(w => 
//     w.id?.toString() === warehouseId.toString() || 
//     w.warehouse_id?.toString() === warehouseId.toString()
//   );
  
//   return warehouse?.warehouse_code || warehouse?.code || '';
// }

// downloadTemplate() {
//   const headers = ['Item Code', 'Item Name', 'Opening Balance', 'Unit Price', 'UOM'];
  
//   const sampleData = [
   
//   ];
  
//   const ws: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([headers, ...sampleData]);
//   const wb: XLSX.WorkBook = XLSX.utils.book_new();
//   XLSX.utils.book_append_sheet(wb, ws, 'Stock Opening Template');
  
//   // Set column widths
//   const colWidths = [
//     { wch: 15 }, // Item Code
//     { wch: 40 }, // Item Name
//     { wch: 15 }, // Opening Balance
//     { wch: 12 }, // Unit Price
//     { wch: 10 }  // UOM
//   ];
//   ws['!cols'] = colWidths;
  
//   // Save the file
//   XLSX.writeFile(wb, 'stock_opening_template.xlsx');
// }

// async enrichItemDataAsync(item: any) {
//   try {
//     // Fetch item details from API
//     const response = await this.apiService.get(`items/${item.item_id}`).toPromise();
//     if (response?.data) {
//       const itemData = response.data;
      
//       item.item_description = itemData.name;
//       item.uom_code = itemData.p_uom_name || itemData.uom_group_id;
//       item.converted_uom_id = itemData.uom_group_id;
      
//       if (itemData.accounts) {
//         item.account = itemData.accounts.account_no;
//         item.account_id = itemData.accounts.ca_account_id;
//       }
//     }
//   } catch (error) {
//     console.error('Error fetching item details:', error);
//   }
// }
// }

import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, NgForm, NgModel } from '@angular/forms';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { ActivatedRoute, Router } from '@angular/router';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { SalesempComponent } from 'src/app/masters/salesemp/salesemp.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { ModalService } from 'src/app/_services/modal.service';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { FindwhseComponent } from 'src/app/masters/warehouses/findwhse/findwhse.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { UomConversionService } from 'src/app/_services/uom-conversion.service';
import { v4 as uuidv4 } from 'uuid';
import { ViewjournalComponent } from '../../journal-entry/viewjournal/viewjournal.component';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { DecimalPipe } from '@angular/common';

import { forkJoin } from 'rxjs';
import { SapMultiPasteData } from 'src/app/_directive/sap-multi-paste.directive';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-add-stock-opening',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-stock-opening.component.html',
  styleUrls: ['./add-stock-opening.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddStockOpeningComponent implements OnInit {
  stockOpeningForm: FormGroup;
  model: any = {
    posting_date: '',
    document_date: '',
    document_no: '',
    ref_no: '',
    price_source: 'Item Cost',
    remarks: '',
    journal_remark: '',
    items: [{
      id: '',
      item_id: '',
      item_no: '',
      item_description: '',
      warehouse: '',
      opening_balance: 0,
      unit_price: 0,
      total: 0,
      account: '',
      // New fields for enhanced item data
      model_no: '',
      supplier_model_no: '',
      hsn: '',
      brand: '',
      preferred_vendor: '',
      item_group: '',
      sub_group_1: '',
      sub_group_2: '',
      uom: '',
      mrp: 0,
      selling_price: 0,
      dp_price: 0,
      minimum: 0,
      maximum: 0,
      spec: '',
      image: '',
      batch: ''
    }]
  };

  searchIconActive: boolean;
  loading = false;
  btnName: any = "Ok";
  @Input() modelType: any = 'Card';
  @Output() selectedStockOpening: EventEmitter<any> = new EventEmitter<any>();
  @ViewChild('fileInput') fileInput: ElementRef;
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
// For item search dropdown
  itemSearchResults: any[][] = [];
  dropdownPosition = { top: 0, left: 0, width: 0 };
  activeDropdownIndex: number = -1;
  // Dropdown data
  priceSources = ['Item Cost', 'Last Purchase Price', 'Standard Price', 'Moving Average'];
  warehouseList: any[] = [];
  itemList: any[] = [];
  accountList: any[] = [];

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
    private uomService: UomConversionService,
    private route: ActivatedRoute,
    private tabService: TabService,
    private alertService: AlertService,
    private cdr: ChangeDetectorRef,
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

      if (this.id == "") {
        this.btnName = "Save";
        this.getNextDocumentNo();
        let posting_date = this.current_date.toISOString().slice(0, 10);
        this.model.posting_date = posting_date;
        this.model.document_date = posting_date;
      } else {
        this.editMode = true;
        this.btnName = "Update";
        this.getItemData(this.id);
      }
    });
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
    
    if (type == "customer") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "Customer";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.customer = item;
        this.model.customer_id = item.id;
        this.model.name = item.name;
        this.model.payment_term_id = item.payment_terms_id;
        this.model.currency_id = item.currency_id;
        modalRef.close();
      });
    } else if (type == "owner") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.owner = item;
        this.model.owner_id = item.id;
        modalRef.close();
      });
    } else if (type == "sales_emp") {
      modalOptions = {
        keyboard: false,
        size: 'xl'
      };
      modalRef = this.mService.open(SalesempComponent, modalOptions);
    } else if (type == "items") {
  modalOptions = {
    keyboard: false,
    size: 'lg'
  };
  modalRef = this.mService.open(FinditemComponent, modalOptions);
  modalRef.componentInstance.type = "Item_Group_Exclude";
  modalRef.componentInstance.method = "multipleSelect";
  modalRef.componentInstance.selectedWarehouse.subscribe((selectedFilteredItems: any) => {
    console.log("=== SELECTED ITEMS FROM MODAL ===", selectedFilteredItems);
    
    if (!selectedFilteredItems || selectedFilteredItems.length === 0) {
      console.log("No items selected");
      return;
    }

    selectedFilteredItems.forEach((selectedItem: any, idx: number) => {
      console.log(`Processing item ${idx}:`, selectedItem);
      
      // Create a new item object with fields matching the stored procedure expectations
      const newItem = {
        unique_id: uuidv4(),
        
        // Fields expected by sp_CreateStockOpening
        item_code: selectedItem.item_no || selectedItem.item_code,
        item_name: selectedItem.name,
        item_description: selectedItem.name,
        warehouse_code: selectedItem.warehouse_code || '',
        
        // Store these for display and backend
        item_id: selectedItem.id,
        item_no: selectedItem.item_no,
        warehouse: selectedItem.warehouse_name || '',
        warehouse_id: selectedItem.warehouse_id || '',
        
        // Quantity and pricing
        opening_balance: 0,  // User will enter
        unit_price: selectedItem.item_cost || selectedItem.unit_price || 0,
        total: 0,
        
        // Additional fields for the table display
        hsn: selectedItem.hsn_code || selectedItem.hsn || '',
        brand: selectedItem.brand || '',
        preferred_vendor: selectedItem.preferred_vendor || selectedItem.prefered_vendor_name || '',
        item_group: selectedItem.item_group || selectedItem.group_name || '',
        sub_group_1: selectedItem.sub_group_1 || '',
        sub_group_2: selectedItem.sub_group_2 || '',
        uom: selectedItem.uom_name || selectedItem.uom || 'Nos',
        batch: selectedItem.batch || '',
        model_no: selectedItem.model_no || selectedItem.item_no,
        supplier_model_no: selectedItem.supplier_model_no || '',
        mrp: selectedItem.mrp || 0,
        selling_price: selectedItem.selling_price || 0,
        dp_price: selectedItem.dp_price || 0,
        minimum: selectedItem.minimum || selectedItem.i_minimum || 0,
        maximum: selectedItem.maximum || selectedItem.i_maximum || 0,
        spec: selectedItem.specification || selectedItem.spec || '',
        image: selectedItem.product_image || selectedItem.image || '',
        
        // Additional fields
        discount: 0,
        remarks: '',
        tax_amount: 0,
        stock_available: selectedItem.stock_available || 0
      };
      
      console.log("Created new item object:", newItem);
      
      // Remove any existing empty items
      this.model.items = this.model.items.filter(existingItem => 
        existingItem.item_id && existingItem.item_id !== '' && existingItem.item_id !== null
      );
      
      // Add the new item
      this.model.items.push(newItem);
      
      console.log("Current model.items after push:", this.model.items);
    });
    
    // Add an empty row for next entry
    this.addEmptyItem();
    
    modalRef.close();
  });
} else if (type == "freight_charges") {
      console.log("this.model.freight_charges:", this.model.freight_charges)
      modalRef = this.mService.open(FreightChargesComponent, modalOptions);
      modalRef.componentInstance.freight_charges = this.model.freight_charges || [];
      modalRef.componentInstance.module_type = 'sales';
      modalRef.componentInstance.freightCharges.subscribe((item: any) => {
        console.log('freight charges:', item);
        this.model.freight_charges = item.freight_charges;
        let freight_tax_amount = item.freight_tax_amount;
        let freight_amount = item.freight_amount;
        this.model.freight_tax_amount = freight_tax_amount;
      });
    } else if (type == "accounts") {
      modalOptions = {
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindcaComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.items[index].account = item.account_no;
        this.model.items[index].account_id = item.id;
        modalRef.close();
      });
    } else if (type == "warehouse") {
      modalOptions = {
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

addEmptyItem() {
  const lastItem = this.model.items[this.model.items.length - 1];
  
  if (lastItem && lastItem.item_id && lastItem.item_id !== '') {
    this.model.items.push({
      unique_id: uuidv4(),
      item_code: '',
      item_id: '',
      item_no: '',
      item_name: '',
      item_description: '',
      warehouse: '',
      warehouse_code: '',
      warehouse_id: '',
      opening_balance: 0,
      unit_price: 0,
      total: 0,
      hsn: '',
      brand: '',
      preferred_vendor: '',
      item_group: '',
      sub_group_1: '',
      sub_group_2: '',
      uom: '',
      batch: '',
      model_no: '',
      supplier_model_no: '',
      mrp: 0,
      selling_price: 0,
      dp_price: 0,
      minimum: 0,
      maximum: 0,
      spec: '',
      image: '',
      discount: 0,
      remarks: '',
      tax_amount: 0,
      stock_available: 0
    });
  }
}

  closeModal() {
    this.activeModal.close();
  }

  getItemData(item_id: any) {
    this.apiService.get('stock-opening/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
        }
      );
  }

  back() {
    this.tabService.back('inventory/stock-opening', this.tabId);
  }

  getNextDocumentNo() {
    this.apiService.get('stock-opening/getNextDocumentNo')
      .subscribe(
        data => {
          this.model.document_no = typeof data.data === 'number' ? data.data.toString() : data.data;
          this.model.ref_no = "STK-OP-" + data.data;
        }
      );
  }

  addInput(item: any) {
    const allItemsHaveIds = this.model.items.every(item => item.item_no != '');
    if (allItemsHaveIds) {
      this.model.items.push({
        item_id: '',
        item_no: '',
        item_description: '',
        warehouse: '',
        opening_balance: 0,
        unit_price: 0,
        total: 0,
        account: '',
        model_no: '',
        supplier_model_no: '',
        hsn: '',
        brand: '',
        preferred_vendor: '',
        item_group: '',
        sub_group_1: '',
        sub_group_2: '',
        uom: '',
        mrp: 0,
        selling_price: 0,
        dp_price: 0,
        minimum: 0,
        maximum: 0,
        spec: '',
        image: '',
        batch: ''
      });
    }
  }

  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value;
    this.model.items[index][field] = val;

    if (field === "opening_balance" || field === "unit_price") {
      this.calculateTotal(index);
    }
  }

  calculateTotal(index: number) {
    const quantity = parseFloat(this.model.items[index].opening_balance) || 0;
    const unitPrice = parseFloat(this.model.items[index].unit_price) || 0;
    this.model.items[index].total = quantity * unitPrice;
  }

  send() { this.ngForm.onSubmit(undefined); }

  // saveFormsubmit(f: NgForm) {
  //   if (!this.model.posting_date || !this.model.document_date || !this.model.document_no) {
  //     this.alertService.showAlert("Required Fields", "Please fill in all required fields.");
  //     return;
  //   }

  //   const validItems = this.model.items.filter(item =>
  //     item.item_no && item.warehouse && item.opening_balance > 0
  //   );

  //   if (validItems.length === 0) {
  //     this.alertService.showAlert("Items", "Please add at least one valid item with opening balance.");
  //     return;
  //   }

  //   let dataModel = this.model;
  //   console.log("dataModel:", dataModel);

  //   if (this.editMode) {
  //     this.updateItem(dataModel);
  //   } else {
  //     this.saveItem(dataModel);
  //   }
  // }
saveFormsubmit(f: NgForm) {
  if (!this.model.posting_date || !this.model.document_date || !this.model.document_no) {
    this.alertService.showAlert("Required Fields", "Please fill in all required fields.");
    return;
  }

  // Check if there are any items
  if (!this.model.items || this.model.items.length === 0) {
    this.alertService.showAlert("Items Required", "Please add at least one item to the stock opening.");
    return;
  }

  // Validate each item and collect errors
  let hasError = false;
  let errorMessages: string[] = [];
  let hasAnyItemWithId = false;

  for (let i = 0; i < this.model.items.length; i++) {
    const item = this.model.items[i];
    const rowNum = i + 1;
    
    // Skip completely empty rows (no item selected at all)
    const hasItemId = item.item_id && item.item_id !== '';
    const hasItemNo = item.item_no && item.item_no !== '';
    const hasModelNo = item.model_no && item.model_no !== '';
    
    const isItemSelected = hasItemId || hasItemNo || hasModelNo;
    
    if (!isItemSelected) {
      // This is an empty row, skip it
      continue;
    }

    // We have at least one valid item selected
    hasAnyItemWithId = true;
    
    // Check if warehouse is selected
    if (!item.warehouse || item.warehouse === '') {
      errorMessages.push(`Row ${rowNum}: Warehouse is required for item "${item.item_no || item.model_no || 'Unknown'}"`);
      hasError = true;
    }
    
    // Check if unit_price is provided and greater than 0
    if (!item.unit_price || item.unit_price === 0) {
      errorMessages.push(`Row ${rowNum}: Unit Price is required and must be greater than 0 for item "${item.item_no || item.model_no || 'Unknown'}"`);
      hasError = true;
    }
    
    // Check if opening_balance is provided and greater than 0
    if (!item.opening_balance || item.opening_balance === 0) {
      errorMessages.push(`Row ${rowNum}: Opening Balance is required and must be greater than 0 for item "${item.item_no || item.model_no || 'Unknown'}"`);
      hasError = true;
    }
  }

  if (!hasAnyItemWithId) {
    this.alertService.showAlert("No Valid Items", "Please add at least one valid item by searching and selecting an item.");
    return;
  }

  if (hasError) {
    // Show all validation errors in a single alert
    this.alertService.showAlert("Validation Errors", errorMessages.join('\n\n'));
    return;
  }
  // Filter out empty items and ensure all required fields are present
  const validItems = this.model.items.filter(item =>
    item.item_id &&
    item.item_id !== '' &&
    item.opening_balance > 0
  ).map(item => {
    const warehouseCode = item.warehouse_code || this.extractWarehouseCode(item.warehouse);
    const batch = (item.batch || '').trim() || this.generateAutoBatchNo(warehouseCode);

    return {
      // Map to the structure expected by the stored procedure
      unique_id: item.unique_id,
      item_code: item.item_code || item.item_no,
      item_name: item.item_name || item.item_description,
      item_description: item.item_description,
      warehouse_code: warehouseCode,
      opening_balance: item.opening_balance,
      unit_price: item.unit_price,
      total: item.opening_balance * item.unit_price,
      hsn: item.hsn,
      brand: item.brand,
      preferred_vendor: item.preferred_vendor,
      item_group: item.item_group,
      sub_group_1: item.sub_group_1,
      sub_group_2: item.sub_group_2,
      uom: item.uom,
      batch
    };
  });

  if (validItems.length === 0) {
    this.alertService.showAlert("Items", "Please add at least one valid item with opening balance.");
    return;
  }

  let dataModel = {
    posting_date: this.model.posting_date,
    document_date: this.model.document_date,
    document_no: this.model.document_no,
    ref_no: this.model.ref_no,
    price_source: this.model.price_source,
    remarks: this.model.remarks,
    journal_remark: this.model.journal_remark,
    ref_no1: this.model.ref_no1,
    ref_no2: this.model.ref_no2,
    items: validItems
  };
  
  console.log("Data being sent to backend:", JSON.stringify(dataModel, null, 2));

  if (this.editMode) {
    this.updateItem(dataModel);
  } else {
    this.saveItem(dataModel);
  }
}

// Helper method to extract warehouse code from warehouse string
extractWarehouseCode(warehouse: string): string {
  if (!warehouse) return '';
  // Extract code like "WHS008" from "WHS008 - Peedampalli"
  const match = warehouse.match(/^([A-Z0-9]+)/);
  return match ? match[1] : warehouse;
}

// Auto-generate a batch number (OB/<warehouse code>/<timestamp>) for a line item
// that was left without one. Timestamp-based so it stays unique across documents,
// not just within one save; the per-call counter avoids collisions when several
// rows in the same save land in the same millisecond.
private autoBatchCounter = 0;
generateAutoBatchNo(warehouseCode: string): string {
  const key = warehouseCode || 'NA';
  this.autoBatchCounter++;
  return `OB/${key}/${Date.now()}${this.autoBatchCounter}`;
}

  saveItem(model: any) {
    this.apiService.post('stock-opening/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
             FinditemComponent.clearCache(); 
            if (this.modelType == "Card")
              this.back();
            else {
              this.selectedStockOpening.emit('');
              this.activeModal.close();
            }
          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }

  updateItem(model: any) {
    let itemId = model.id;
    this.apiService.post('stock-opening/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
             FinditemComponent.clearCache(); 
            this.toastr.success(data.message, 'Success');
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          var dataList = data.data;
          this.warehouseList = dataList?.warehouse_list || [];
          this.itemList = dataList?.item_list || [];
          this.accountList = dataList?.account_list || [];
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

  viewJournal(journal_id: any) {
    const modalOptions = {
      keyboard: false,
      size: 'xl'
    };
    const modalRef = this.mService.open(ViewjournalComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = journal_id;
  }

  //////////Excel Upload//////////////////
  uploadItems() {
    this.fileInput.nativeElement.click();
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.readExcelFile(file);
    }
    event.target.value = '';
  }

readExcelFile(file: File) {
  const reader = new FileReader();
  
  reader.onload = (e: any) => {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      
      // Find the sheet that has Batch column (FINAL SHEET or sheet with 21 columns)
      let targetSheetName = '';
      let targetSheet = null;
      
      for (const sheetName of workbook.SheetNames) {
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: "" }) as any[][];
        
        // Check if this sheet has Batch column (look for 'Batch' in first few rows)
        for (let i = 0; i < Math.min(jsonData.length, 10); i++) {
          const row = jsonData[i];
          if (row && Array.isArray(row) && row.includes && row.includes('Batch')) {
            targetSheetName = sheetName;
            targetSheet = worksheet;
            console.log(`Found Batch column in sheet: ${sheetName}`);
            break;
          }
        }
        if (targetSheet) break;
      }
      
      // If no sheet with Batch found, use the first sheet
      if (!targetSheet) {
        targetSheetName = workbook.SheetNames[0];
        targetSheet = workbook.Sheets[targetSheetName];
        console.log(`No Batch column found, using sheet: ${targetSheetName}`);
      }
      
      const jsonData = XLSX.utils.sheet_to_json(targetSheet, { 
        header: 1, 
        defval: "",
        blankrows: false
      }) as any[][];
      
      console.log('Sheet name used:', targetSheetName);
      console.log('First row:', jsonData[0]);
      console.log('First row length:', jsonData[0]?.length);
      
      this.processExcelData(jsonData);
    } catch (error) {
      console.error('Error reading Excel file:', error);
      this.alertService.showAlert('Error', 'Failed to read Excel file. Please check the file format.');
    }
  };
  
  reader.readAsArrayBuffer(file);
}

processExcelData(data: any[]) {
  if (data.length < 3) {
    this.alertService.showAlert('Warning', 'Excel file is empty or has no data rows.');
    return;
  }

  // Find the actual data start (skip header rows)
  let startRow = 0;
  let headerRow = null;
  
  for (let i = 0; i < data.length; i++) {
    if (data[i] && data[i][0] === 'ModelNo') {
      startRow = i + 1;
      headerRow = data[i];
      break;
    }
  }

  if (startRow === 0) {
    this.alertService.showAlert('Warning', 'Invalid Excel format. Could not find ModelNo column.');
    return;
  }

  console.log('Header row:', headerRow);
  console.log('Header row length:', headerRow.length);

  // Find column indexes dynamically
  const colIndexes: any = {};
  for (let i = 0; i < headerRow.length; i++) {
    const colName = headerRow[i];
    if (colName) {
      colIndexes[colName.toString().trim()] = i;
    }
  }
  
  console.log('Column indexes:', colIndexes);

  this.model.items = [];
  let successCount = 0;
  let errorCount = 0;

  for (let i = startRow; i < data.length; i++) {
    const row = data[i];
    
    // Skip empty rows
    if (!row || row.length === 0) continue;
    
    // Check if row has any meaningful data
    const modelNo = row[colIndexes['ModelNo']] || '';
    if (!modelNo || modelNo.toString().trim() === '') continue;
    
    console.log(`Processing row ${i}:`, row);
    
    try {
      // Get values using column indexes
      const modelNoVal = (row[colIndexes['ModelNo']] || '').toString().trim();
      const supplierModelNo = (row[colIndexes['Supplier Model No']] || '').toString().trim();
      const description = (row[colIndexes['Description']] || '').toString().trim();
      const quantity = parseFloat(row[colIndexes['Quantity']]) || 0;
      const rate = parseFloat(row[colIndexes['Rate']]) || 0;
      const warehouse = (row[colIndexes['WAREHOUSE']] || row[colIndexes['HSN']] || '').toString().trim();
      const hsn = (row[colIndexes['HSN']] || '').toString().trim();
      const brand = (row[colIndexes['Brand']] || '').toString().trim();
      const preferredVendor = (row[colIndexes['Preferred Vendor']] || '').toString().trim();
      const itemGroup = (row[colIndexes['Item Group']] || '').toString().trim();
      const subGroup1 = (row[colIndexes['Sub Group - 1']] || '').toString().trim();
      const subGroup2 = (row[colIndexes['Sub Group - 2']] || '').toString().trim();
      const uom = (row[colIndexes['UOM']] || '').toString().trim();
      const mrp = parseFloat(row[colIndexes['MRP']]) || 0;
      const sellingPrice = parseFloat(row[colIndexes['SELLING PRICE']]) || 0;
      const dpPrice = parseFloat(row[colIndexes['DP PRICE']]) || 0;
      const minimum = parseFloat(row[colIndexes['Minimum']]) || 0;
      const maximum = parseFloat(row[colIndexes['Maximum']]) || 0;
      const spec = (row[colIndexes['SPEC']] || '').toString().trim();
      const image = (row[colIndexes['Image']] || '').toString().trim();
      const batch = (row[colIndexes['Batch']] || '').toString().trim();
      
      console.log(`Extracted - ModelNo: ${modelNoVal}, Batch: ${batch}`);

      // Only add if we have model number and quantity > 0
      if (modelNoVal && quantity !== 0) {
        const newItem = {
          unique_id: uuidv4(),
          item_id: modelNoVal,
          item_no: modelNoVal,
          item_code: modelNoVal,
          item_description: description || modelNoVal,
          item_name: description || modelNoVal,
          warehouse: warehouse,
          warehouse_id: '',
          warehouse_code: warehouse,
          stock_available: 0,
          opening_balance: Math.abs(quantity), // Use absolute value for negative quantities
          unit_price: rate,
          total: Math.abs(quantity) * rate,
          account: '',
          account_id: '',
          uom_code: uom || '',
          converted_uom_id: '',
          inventory_account_id: '',
          inventory_increase_account_id: '',
          inventory_decrease_account_id: '',
          costofgoods_account_id: '',
          revenue_account_id: '',
          expense_account_id: '',
          return_account_id: '',
          item_group_id: '',
          group_name: itemGroup,
          profit_percent: 0,
          discount: 0.00,
          remarks: quantity < 0 ? 'Negative quantity - adjustment' : '',
          tax_amount: 0,
          // All fields mapped correctly
          model_no: modelNoVal,
          supplier_model_no: supplierModelNo,
          hsn: hsn,
          brand: brand,
          preferred_vendor: preferredVendor,
          item_group: itemGroup,
          sub_group_1: subGroup1,
          sub_group_2: subGroup2,
          uom: uom || '',
          mrp: mrp,
          selling_price: sellingPrice,
          dp_price: dpPrice,
          minimum: minimum,
          maximum: maximum,
          spec: spec,
          image: image,
          batch: batch
        };
        
        console.log(`Created item - ModelNo: ${modelNoVal}, Batch: ${batch}`);
        this.model.items.push(newItem);
        successCount++;
      }
      
    } catch (error) {
      console.error(`Error processing row ${i + 1}:`, error);
      errorCount++;
    }
  }
  
  console.log('Final items count:', this.model.items.length);
  console.log('Sample batch values:', this.model.items.slice(0, 5).map(item => ({ model: item.model_no, batch: item.batch })));
  
  if (this.model.items.length > 0) {
    this.addInput(null);
  }
  
  if (successCount > 0) {
    this.toastr.success(`${successCount} items uploaded successfully${errorCount > 0 ? `, ${errorCount} items failed` : ''}`, 'Success');
  } else {
    this.toastr.error('No items were uploaded successfully', 'Error');
  }
}
  downloadTemplate() {
    const headers = [
      'ModelNo', 
      'Supplier Model No', 
      'Description', 
      'Quantity', 
      'Rate', 
      'WAREHOUSE', 
      'HSN', 
      'Brand', 
      'Preferred Vendor', 
      'Item Group', 
      'Sub Group - 1', 
      'Sub Group - 2', 
      'UOM', 
      'MRP', 
      'SELLING PRICE', 
      'DP PRICE', 
      'Minimum', 
      'Maximum', 
      'SPEC', 
      'Image', 
      'Batch'
    ];
    
    const sampleData = [
    
    ];
    
    const ws: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([headers, ...sampleData]);
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Stock Opening Template');
    
    // Set column widths
    const colWidths = [
      { wch: 12 }, // ModelNo
      { wch: 18 }, // Supplier Model No
      { wch: 35 }, // Description
      { wch: 10 }, // Quantity
      { wch: 12 }, // Rate
      { wch: 15 }, // WAREHOUSE
      { wch: 12 }, // HSN
      { wch: 15 }, // Brand
      { wch: 20 }, // Preferred Vendor
      { wch: 15 }, // Item Group
      { wch: 18 }, // Sub Group - 1
      { wch: 18 }, // Sub Group - 2
      { wch: 8 },  // UOM
      { wch: 12 }, // MRP
      { wch: 15 }, // SELLING PRICE
      { wch: 12 }, // DP PRICE
      { wch: 10 }, // Minimum
      { wch: 10 }, // Maximum
      { wch: 40 }, // SPEC
      { wch: 15 }, // Image
      { wch: 12 }  // Batch
    ];
    ws['!cols'] = colWidths;
    
    XLSX.writeFile(wb, 'stock_opening_template.xlsx');
  }

  onItemSearch(event: any, index: number): void {
    const query = event.target.value?.trim().toLowerCase();

    // If item already selected for this row, restore and block
    if (this.model.items[index].item_id) {
        event.target.value = this.model.items[index].model_no || this.model.items[index].item_no;
        return;
    }

    if (!query || query.length < 1) {
        this.itemSearchResults[index] = [];
        this.activeDropdownIndex = -1;
        return;
    }

    // Get already selected item_ids from other rows
    const selectedItemIds = this.model.items
        .filter((_: any, i: number) => i !== index)
        .map((item: any) => item.item_id)
        .filter((id: any) => id);

    const results = this.itemList?.filter((item: any) => {
        const itemNo = (item.item_no || '').toString().toLowerCase();
        const itemName = (item.name || '').toString().toLowerCase();
        return itemNo.includes(query) || itemName.includes(query);
    }) || [];

    // Toast only if exact match with already selected item
    const duplicate = results.find((item: any) => {
        if (!selectedItemIds.includes(item.id)) return false;
        const itemNo = (item.item_no || '').toString().toLowerCase();
        const itemName = (item.name || '').toString().toLowerCase();
        return itemNo === query || itemName === query;
    });

    if (duplicate) {
        this.toastr.warning(`"${duplicate.name}" is already added in another line item.`);
    }

    // Filter out already selected items
    this.itemSearchResults[index] = results
        .filter((item: any) => !selectedItemIds.includes(item.id))
        .slice(0, 50);

    if (this.itemSearchResults[index].length > 0) {
        this.activeDropdownIndex = index;
        const inputEl = event.target as HTMLInputElement;
        const rect = inputEl.getBoundingClientRect();
        this.dropdownPosition = {
            top: rect.bottom,
            left: rect.left,
            width: rect.width + 38
        };
    } else {
        this.activeDropdownIndex = -1;
    }
}

// selectItemFromSearch(selectedItem: any, index: number): void {
//     this.itemSearchResults[index] = [];
//     this.activeDropdownIndex = -1;

//     const item = this.model.items[index];
//     item.item_id = selectedItem.id;
//     item.item_no = selectedItem.item_no;
//     item.model_no = selectedItem.model_no || selectedItem.item_no;
//     item.item_name = selectedItem.name;
//     item.item_description = selectedItem.name;
//     item.item_code = selectedItem.item_no;
//     item.hsn = selectedItem.hsn_code || selectedItem.hsn || '';
//     item.brand = selectedItem.brand || '';
//     item.preferred_vendor = selectedItem.preferred_vendor || selectedItem.prefered_vendor_name || '';
//     item.item_group = selectedItem.item_group || selectedItem.group_name || '';
//     item.sub_group_1 = selectedItem.sub_group_1 || '';
//     item.sub_group_2 = selectedItem.sub_group_2 || '';
//     item.uom = selectedItem.uom_name || selectedItem.uom || 'Nos';
//     item.mrp = selectedItem.mrp || 0;
//     item.selling_price = selectedItem.selling_price || 0;
//     item.dp_price = selectedItem.dp_price || 0;
//     item.unit_price = selectedItem.item_cost || selectedItem.unit_price || 0;
//     item.stock_available = selectedItem.stock_available || 0;
//     item.unique_id = item.unique_id || uuidv4();

//     this.calculateTotal(index);
//     this.addEmptyItem();
// }

selectItemFromSearch(selectedItem: any, index: number): void {
    this.itemSearchResults[index] = [];
    this.activeDropdownIndex = -1;

    const item = this.model.items[index];
    console.log("item", item);
    
    // Ensure the item object has all required properties
    const updatedItem = {
        ...item,
        // Core identification fields
        item_id: selectedItem.id,
        item_no: selectedItem.item_no,
        model_no: selectedItem.model_no || selectedItem.item_no,
        supplier_model_no: selectedItem.supplier_model_no || '',
        item_name: selectedItem.name,
        item_description: selectedItem.name,
        item_code: selectedItem.item_no,
        unique_id: item.unique_id || uuidv4(),
        
        // Classification fields
        hsn: selectedItem.hsn_code || selectedItem.hsn || '',
        brand: selectedItem.brand || '',
        preferred_vendor: selectedItem.preferred_vendor || selectedItem.prefered_vendor_name || '',
        item_group: selectedItem.item_group || selectedItem.group_name || '',
        sub_group_1: selectedItem.sub_group_1 || '',
        sub_group_2: selectedItem.sub_group_2 || '',
        
        // Unit and pricing fields
        uom: selectedItem.uom_name || selectedItem.uom || 'Nos',
        mrp: selectedItem.mrp || 0,
        selling_price: selectedItem.selling_price || 0,
        dp_price: selectedItem.dp_price || 0,
        unit_price: selectedItem.item_cost || selectedItem.unit_price || 0,
        
        // Stock fields
        stock_available: selectedItem.stock_available || 0,
        minimum: selectedItem.minimum || selectedItem.i_minimum || 0,
        maximum: selectedItem.maximum || selectedItem.i_maximum || 0,
        
        // Additional fields
        spec: selectedItem.specification || selectedItem.spec || '',
        image: selectedItem.product_image || selectedItem.image || '',
        batch: selectedItem.batch || '',
        
        // Warehouse fields
        warehouse_code: selectedItem.warehouse_code || '',
        warehouse: selectedItem.warehouse_name || '',
        warehouse_id: selectedItem.warehouse_id || '',
        
        // Opening balance fields
        opening_balance: 0,
        total: 0,
        discount: 0,
        remarks: '',
        tax_amount: 0
    };
    
    // Assign the updated object back to the array
    this.model.items[index] = updatedItem;

    this.calculateTotal(index);
    this.addEmptyItem();
}

hideDropdown(index: number): void {
    setTimeout(() => {
        this.itemSearchResults[index] = [];
        this.activeDropdownIndex = -1;
    }, 200);
}

  private normalize(val: any): string {
    return (val || '').toString().trim().toLowerCase();
  }

  onItemsMultiPaste(data: SapMultiPasteData): void {
    if (!data.items || data.items.length === 0) return;

    if (!this.itemList || this.itemList.length === 0) {
      this.apiService.get('items/getAllList').subscribe({
        next: (res: any) => {
          this.itemList = res?.data || [];
          this.processItemsPaste(data);
        },
        error: () => {
          this.processItemsPaste(data);
        }
      });
    } else {
      this.processItemsPaste(data);
    }
  }

  private processItemsPaste(data: SapMultiPasteData): void {
    this.itemSearchResults = [];
    this.activeDropdownIndex = -1;

    const matchedList: any[] = [];
    const notFoundList: string[] = [];
    const duplicateList: string[] = [];
    const alreadySelectedIds = this.model.items
      .filter((it: any) => it.item_id && it.item_id !== '')
      .map((it: any) => it.item_id);

    data.items.forEach((itemText: string) => {
      const cleanText = (itemText || '').toString().trim();
      if (!cleanText) return;
      const searchVal = this.normalize(cleanText);
      const matched = this.itemList?.find((it: any) =>
        this.normalize(it.item_no) === searchVal ||
        this.normalize(it.model_no) === searchVal ||
        this.normalize(it.name) === searchVal
      );

      if (matched) {
        if (alreadySelectedIds.includes(matched.id)) {
          duplicateList.push(matched.item_no || matched.name);
        } else {
          alreadySelectedIds.push(matched.id);
          matchedList.push(matched);
        }
      } else {
        notFoundList.push(cleanText);
      }
    });

    if (duplicateList.length > 0) {
      this.toastr.error(`Duplicate item(s) skipped: ${duplicateList.join(', ')}`, 'Validation Error');
    }

    if (matchedList.length === 0 && notFoundList.length > 0) {
      this.toastr.warning(`Item(s) not found in master: ${notFoundList.join(', ')}`);
      return;
    }

    if (matchedList.length === 0) return;

    const fetches = matchedList.map((matched: any) =>
      this.apiService.get(`items/${matched.id}`)
    );

    forkJoin(fetches).subscribe({
      next: (responses: any[]) => {
        responses.forEach((response: any, idx: number) => {
          if (response?.status === 'success') {
            const selectedItem = response.data;
            const matched = matchedList[idx];

            const newItem = {
              unique_id: uuidv4(),
              item_code: selectedItem.item_no || selectedItem.item_code || matched.item_no,
              item_name: selectedItem.name,
              item_description: selectedItem.name,
              warehouse_code: selectedItem.warehouse_code || '',
              item_id: selectedItem.id,
              item_no: selectedItem.item_no || matched.item_no,
              warehouse: selectedItem.warehouse_name || '',
              warehouse_id: selectedItem.warehouse_id || '',
              opening_balance: 0,
              unit_price: selectedItem.item_cost || selectedItem.unit_price || 0,
              total: 0,
              hsn: selectedItem.hsn_code || selectedItem.hsn || '',
              brand: selectedItem.brand || '',
              preferred_vendor: selectedItem.preferred_vendor || selectedItem.prefered_vendor_name || '',
              item_group: selectedItem.item_group || selectedItem.group_name || '',
              sub_group_1: selectedItem.sub_group_1 || '',
              sub_group_2: selectedItem.sub_group_2 || '',
              uom: selectedItem.uom_name || selectedItem.uom || 'Nos',
              batch: selectedItem.batch || '',
              model_no: selectedItem.model_no || selectedItem.item_no || matched.item_no,
              supplier_model_no: selectedItem.supplier_model_no || '',
              mrp: selectedItem.mrp || 0,
              selling_price: selectedItem.selling_price || 0,
              dp_price: selectedItem.dp_price || 0,
              minimum: selectedItem.minimum || selectedItem.i_minimum || 0,
              maximum: selectedItem.maximum || selectedItem.i_maximum || 0,
              spec: selectedItem.specification || selectedItem.spec || '',
              image: selectedItem.product_image || selectedItem.image || '',
              discount: 0,
              remarks: '',
              tax_amount: 0,
              stock_available: selectedItem.stock_available || 0
            };

            this.model.items.push(newItem);
          }
        });

        this.model.items = this.model.items.filter((existingItem: any) =>
          existingItem.item_id && existingItem.item_id !== '' && existingItem.item_id !== null
        );

        this.addEmptyItem();
        this.toastr.success(`${matchedList.length} item(s) pasted and added successfully!`);
        if (notFoundList.length > 0) {
          this.toastr.warning(`Item(s) not found in master: ${notFoundList.join(', ')}`);
        }
      },
      error: (err) => {
        console.error('Error fetching items on multi paste:', err);
        this.toastr.error('Failed to fetch details for some pasted items.');
      }
    });
  }

  onWarehouseMultiPaste(data: SapMultiPasteData): void {
    if (!data || !data.items || data.items.length === 0) return;

    if (!this.warehouseList || this.warehouseList.length === 0) {
      this.apiService.get('warehouses').subscribe({
        next: (res: any) => {
          this.warehouseList = res?.data || [];
          this.processWarehousePaste(data);
        },
        error: () => {
          this.apiService.get('common/getDropdownData').subscribe({
            next: (dropRes: any) => {
              this.warehouseList = dropRes?.data?.warehouse_list || [];
              this.processWarehousePaste(data);
            },
            error: () => {
              this.processWarehousePaste(data);
            }
          });
        }
      });
    } else {
      this.processWarehousePaste(data);
    }
  }

  private processWarehousePaste(data: SapMultiPasteData): void {
    const rawWhseCodes = data.items;
    const startIndex = data.startIndex;
    const notFoundWhse: string[] = [];
    let updatedCount = 0;

    rawWhseCodes.forEach((whseText: string, offset: number) => {
      const rowIndex = startIndex + offset;
      const cleanText = (whseText || '').toString().trim();
      if (!cleanText) return;

      const normText = this.normalize(cleanText);

      // Match against warehouseList by warehouse_code, warehouse_name, code, name, id, or "code - name"
      const matched = (this.warehouseList || []).find((w: any) => {
        const code = this.normalize(w.warehouse_code || w.code || '');
        const name = this.normalize(w.warehouse_name || w.name || '');
        const full = `${code} - ${name}`.toLowerCase();
        const idStr = (w.id || '').toString();
        return (code && normText === code) ||
               (name && normText === name) ||
               (full && normText === full) ||
               (idStr && normText === idStr) ||
               (code && normText.startsWith(code)) ||
               (name && normText.startsWith(name)) ||
               (code && normText.includes(code)) ||
               (name && normText.includes(name));
      });

      if (matched) {
        if (this.model.items[rowIndex]) {
          const whseCode = matched.warehouse_code || matched.code || '';
          const whseName = matched.warehouse_name || matched.name || '';
          const fullName = whseCode && whseName
            ? `${whseCode} - ${whseName}`
            : (whseName || whseCode || cleanText);

          this.model.items[rowIndex] = {
            ...this.model.items[rowIndex],
            warehouse: fullName,
            warehouse_name: fullName,
            warehouse_code: whseCode,
            warehouse_id: matched.id
          };
          updatedCount++;
        }
      } else {
        // Skip unmatched warehouse completely
        notFoundWhse.push(cleanText);
      }
    });

    this.model.items = [...this.model.items];
    this.cdr.detectChanges();

    if (updatedCount > 0) {
      this.toastr.success(`${updatedCount} warehouse(s) updated successfully!`);
    }
    if (notFoundWhse.length > 0) {
      this.toastr.warning(`Unmatched warehouse(s) skipped: ${notFoundWhse.join(', ')}`, 'Warning');
    }
  }

  onQuantityMultiPaste(data: SapMultiPasteData): void {
    if (!data || !data.items || data.items.length === 0) return;

    const rawValues = data.items;
    const startIndex = data.startIndex;
    let updatedCount = 0;

    rawValues.forEach((valText: string, offset: number) => {
      const rowIndex = startIndex + offset;
      const cleanText = (valText || '').toString().trim().replace(/,/g, '');
      if (!cleanText && cleanText !== '0') return;

      const numVal = parseFloat(cleanText);
      if (!isNaN(numVal) && this.model.items[rowIndex]) {
        this.model.items[rowIndex] = {
          ...this.model.items[rowIndex],
          opening_balance: numVal
        };
        this.calculateTotal(rowIndex);
        updatedCount++;
      }
    });

    this.model.items = [...this.model.items];
    this.cdr.detectChanges();

    if (updatedCount > 0) {
      this.toastr.success(`${updatedCount} opening balance / quantity value(s) updated successfully!`);
    }
  }

  onPriceMultiPaste(data: SapMultiPasteData): void {
    if (!data || !data.items || data.items.length === 0) return;

    const rawValues = data.items;
    const startIndex = data.startIndex;
    let updatedCount = 0;

    rawValues.forEach((valText: string, offset: number) => {
      const rowIndex = startIndex + offset;
      const cleanText = (valText || '').toString().trim().replace(/,/g, '');
      if (!cleanText && cleanText !== '0') return;

      const numVal = parseFloat(cleanText);
      if (!isNaN(numVal) && this.model.items[rowIndex]) {
        this.model.items[rowIndex] = {
          ...this.model.items[rowIndex],
          unit_price: numVal
        };
        this.calculateTotal(rowIndex);
        updatedCount++;
      }
    });

    this.model.items = [...this.model.items];
    this.cdr.detectChanges();

    if (updatedCount > 0) {
      this.toastr.success(`${updatedCount} unit price(s) updated successfully!`);
    }
  }
}