
import { Component, Input, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { AlertService } from 'src/app/_services/alert.service';
import { ApiService } from 'src/app/_services/api.service';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { TabService } from 'src/app/_services/tab.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ViewjournalComponent } from 'src/app/finance/journal-entry/viewjournal/viewjournal.component';
import { FindbppComponent } from 'src/app/masters/bpproject/findbpp/findbpp.component';
import { AddpartnerComponent } from 'src/app/masters/businesspartner/addpartner/addpartner.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { ViewpartnerComponent } from 'src/app/masters/businesspartner/viewpartner/viewpartner.component';
import { PaymentMeansComponent } from 'src/app/masters/payment-means/payment-means.component';
import { WarehousesComponent } from 'src/app/masters/warehouses/warehouses.component';
import { ViewinvoiceComponent } from 'src/app/purchase/ap-invoice/viewinvoice/viewinvoice.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-view-incoming',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './view-incoming.component.html',
  styleUrl: './view-incoming.component.scss'
})
export class ViewIncomingComponent {


 Math = Math; 
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;
  isEditMode: boolean = false;
  @Input() document_id: any;
  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back()
  };
  loading = false;
  btnName: any;
  searchIconActive: boolean;
  payment_terms_list: any;
  current_date = new Date();
  id: any;
  contact_person_list: any;
  title: string;
 model: any = {
    bp_type: '', 
    vendor_id: '', 
    name: '', 
    bill_to: '', 
    contact_person_id: '', 
    bp_project_id: '', 
    outgoing_no: '', 
    posting_date: '', 
    due_date: '', 
    document_date: '', 
    reference: '', 
    transaction_no: '',
    branch_showroom_id: '',      
    branch_showroom_name: '',    
    sales_emp_id: '',            
    sales_emp_name: '',          
    items: [{ id: '', invocie_id: '', document_no: '' }],
    remarks: '', 
    journal_remarks: '', 
    payment_on_account: '', 
    payment_amount: '', 
    total_amount: '', 
    applied_amount: ''
};
  editMode: boolean;
  selectedItems: any;
  item_list: any;
branchshowroom_list: any = [];
sales_emp_list: any = [];
company_list: any = [];
enable_branch: boolean = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private parentComponent: WarehousesComponent,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private mService: NgbModal,
    private warehouseService: WarehouseService,
    private alertService: AlertService,
       private tabService: TabService,
    public activeModal: NgbActiveModal,
    private contextMenuService: ContextmenuService,
  ) { }

  ngOnInit() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions('incoming_payment');
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions('incoming_payment');

    this.route.params.subscribe(params => {

      if (Object.keys(params).length === 0) {
        this.id = '';
      } else {
        this.id = params['id'] || '';
      }

      console.log("branchId:", params);
      if (this.document_id == "") {
        this.title = "Add Incoming Payments";
        this.btnName = "Save";
        this.getNextItem();

        let posting_date = this.current_date.toISOString().slice(0, 10);
        this.model.posting_date = posting_date;
        this.model.due_date = posting_date; //this.addOneMonth(this.current_date);
        this.model.document_date = posting_date;
      }
      else {
        this.title = "View Incoming Payments";
        this.editMode = true;
        this.isEditMode = false;
        this.btnName = "Ok";
        this.getItemData(this.document_id);

      }
    });
    // this.getDropdownData();
    // this.warehouseService.getLocationList().subscribe(dataList => {
    //   this.location_list = dataList;
    // });
    // this.warehouseService.getStateList().subscribe(dataList => {
    //   this.state_list = dataList;
    // });
    // this.warehouseService.getSalesempList().subscribe(dataList => {
    //   this.sales_emp_list = dataList;
    // });
    // this.warehouseService.getPaymenttermList().subscribe(dataList => {
    //   console.log("Payment term:", dataList );
    //   this.payment_terms_list = dataList;
    // });


  }

  onCheckboxChange(event: Event, value: number) {
    const checkbox = event.target as HTMLInputElement;
    if (checkbox.checked) {
      if (!this.selectedItems.includes(value)) {
        this.selectedItems.push(value);
      }
    } else {
      const index = this.selectedItems.indexOf(value);
      if (index > -1) {
        this.selectedItems.splice(index, 1);
      }
    }
    this.model.item_listed = this.selectedItems.join(',');
  }

  isCheckboxSelected(value: number): boolean {
    if (!this.model?.item_listed) return false;
    return this.model?.item_listed.split(',').map(Number).includes(value);
  }

  saveFormsubmit(f: NgForm) {

    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = dataModel.id;
    let applied_amount = parseFloat(this.model.applied_amount) | 0;
    let total_amount = parseFloat(this.model.total_amount) | 0;
    let diffAmount = applied_amount - total_amount;
    if (diffAmount != 0) {
      this.alertService.showAlert('Warning', diffAmount + ' of the amount to be paid is not matching to existing transcations. Do you want to post this amount as Payment on Account?', 'warning');
      return;
    }
    // console.log(model);
    this.alertService.showConfirm('Are you sure?', 'You cannot change this document after you hvae added it. Continue?')
      .then((result) => {
        if (result.isConfirmed) {
          if (itemId == "" || itemId == undefined) {
            this.saveItem(dataModel);
          }
          else {

            //  this.updateItem(dataModel);
          }
          // this.apiService.post('purchaseorder/generate', model )
          // .subscribe(
          //     data => {
          //       this.toastr.success(data.message, 'Success');
          //       this.model.items = data.data;
          //         // Optionally handle successful deletion here
          //         console.log('Purchase order generated successfully :');
          //         this.purchaseorderFlg = this.model.items.some(item => item.purchase_order_id != null && item.purchase_order_id !== "");

          //     },
          //     error => {
          //         // Handle error scenario
          //         console.error('Error generate PO item:', error);
          //     }
          //);
          //this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
        } else if (result.isDismissed) {
          // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
        }
      });




  }

  saveItem(model: any) {

    this.apiService.post('incomingpayments/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
            this.back();
            //this.modalService.close();
            // this.activeModal.close();
          }
          else {
            this.toastr.success(data.message, 'Error');
          }
        });

  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  setDefaultContactPerson(): void {
    const defaultContact = this.model.vendor.contactPersons.find((person: any) => person.is_default === 1);
    if (defaultContact) {
      this.model.contact_person_id = defaultContact.id;
    }
  }
  calculateSelectedTotal() {
    // Function to calculate total amount of selected items
    const total_amount = this.model.items.filter(item => item.is_selected).reduce((total, item) => total + (item.total_payment || 0), 0);

    let payment_amount = parseFloat(this.model.payment_amount) | 0;
    this.model.open_balance = payment_amount

    this.model.total_amount = total_amount + payment_amount;
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "vendor") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "Vendor";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.vendor = item;
        this.model.vendor_id = item.id;
        this.model.name = item.name;
        this.contact_person_list = item.contactPersons;
        this.model.journal_remarks = "Incoming Payments - " + item.code;
        // console.log('contact_person_list:', this.contact_person_list);
        this.setDefaultContactPerson();
        this.getInvoiceByVendor(item.id);
        modalRef.close();
      });
    }
    else if (type == "payment_terms") {
      const modalRef = this.mService.open('AddpaytermsComponent', modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
    }
    else if (type == "owner") {
      const modalRef = this.mService.open('FindempComponent', modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.owner = item;
        this.model.owner_id = item.id;
        // this.model.owner.name = item.last_name+' '+item.first_name;
        modalRef.close();
      });
    }
    else if (type == "bp_project") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindbppComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.bp_project = item;
        this.model.bp_project_id = item.id;

        modalRef.close();
      });
    }
    else if (type == "sales_emp") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'xl'
      };
      modalRef = this.mService.open('SalesempComponent', modalOptions);
    }
    else if (type == "items") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open('FinditemComponent', modalOptions);
      modalRef.componentInstance.item_listed = 3; //purchase item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.items[index].item_no = item.item_no;
        this.model.items[index].item_id = item.id;
        this.model.items[index].quantity = 1;
        this.model.items[index].unit_price = item.unit_price;
        this.model.items[index].uom_code = item.uom_group_id;
        this.model.items[index].tax_code = item.p_tax_group_id;
        this.model.items[index].discount = 0.00;
        this.model.items[index].item_no = item.item_no;
        // this.model.items[index].total = this.calculateTotal(this.model.items[index]);

        // this.updateGrandTotal();

        // this.addInput('');

        modalRef.close();
      });
    }
    else if (type == "enquiry") {
      modalRef = this.mService.open('', modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        // this.getFindItemData(item, 'enquiry')
      });
    }
    else if (type == "quotation") {
      modalRef = this.mService.open('FindquoteComponent', modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('item:', item);

        // this.getFindItemData(item, 'quotation')
        // this.model = item;
        //this.model.remarks = "Copy from Quotation item";
      });
    }
    else if (type == "orders") {
      modalRef = this.mService.open('FindorderComponent', modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('item:', item);

        // this.getFindItemData(item, 'orders')
        // this.model = item;
        //this.model.remarks = "Copy from Quotation item";
      });
    }

    else if (type == "receipt") {
      modalRef = this.mService.open('FindreceiptComponent', modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('item:', item);

        // this.getFindItemData(item, 'receipt')
        // this.model = item;
        //this.model.remarks = "Copy from Quotation item";
      });
    }
    else if (type == "payment_means") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'xl'
      };
      modalRef = this.mService.open(PaymentMeansComponent, modalOptions);
      modalRef.componentInstance.overall_amount = this.model.total_amount;
      modalRef.componentInstance.payment_means = this.model.payment_means || {};
      modalRef.componentInstance.editMode = true;
      modalRef.componentInstance.paymentMeans.subscribe((item: any) => {
        console.log('paymentMeans:', item);
        this.model.payment_means = item;


        this.model.applied_amount = item.paid_amount;
        //this.updateGrandTotal();
      });
    }

    //  modalRef.componentInstance.modalRef = modalRef;
  }

  addPayment() {
    // Logic to add payment
  }

  cancel() {
    // Logic to cancel
  }

  deselectAll() {
    // Logic to deselect all
  }

  selectAll() {
    // Logic to select all
  }

  addInSequence() {
    // Logic to add in sequence
  }

  back() {
    this.router.navigateByUrl('payments/incoming');
  }

  addInput(item: any) {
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
        remarks: ''
      });

      // Update the grand total
      // this.updateGrandTotal();
    }
  }
  onPayAmountChange(event: any) {
    let payment_amount = parseFloat(event.target.value);
    this.model.open_balance = payment_amount

    const total_amount = this.model.items.filter(item => item.is_selected).reduce((total, item) => total + (item.total_payment || 0), 0);


    this.model.total_amount = total_amount + payment_amount;

  }

  onInputChange(event: any, index: number, field: string) {
    if (field == "is_selected") {
      //this.model.items.forEach(i => i.approved_quote = false);
      let val = event.target.checked;
      this.model.items[index][field] = val;
      console.log('rfq:', val);
      this.calculateSelectedTotal();
    }
    else {
      let val = event.target.value
      this.model.items[index][field] = val;


      // this.model.items[index].total = this.calculateTotal(this.model.items[index]);
      // this.updateGrandTotal();

    }
  }

  // viewInvoice(document_id: any) {
  //   const modalOptions: NgbModalOptions = {
  //     backdrop: 'static',
  //     keyboard: false,
  //     size: 'lg'
  //   };

  //   const modalRef = this.mService.open(ViewinvoiceComponent, modalOptions);
  //   modalRef.componentInstance.modalRef = modalRef;
  //   modalRef.componentInstance.document_id = document_id;
  // }

  viewDocument(doc_type, document_id: any) {
    if (doc_type == "SI") {
      this.modalService.viewDocument('Sales Invoice', document_id);
    }
    else if (doc_type == "APAR") {
      this.modalService.viewDocument('Sales Advance Payment', document_id);
    }
    else if (doc_type == "SCM") {
      this.modalService.viewDocument('Sales Credit Memo', document_id);
    }
    else if (doc_type == "PCM") {
      this.modalService.viewDocument('Purchase Credit Memo', document_id);
    }
  }


  onRightClick(event: MouseEvent, item: any): void {
    event.preventDefault();
    // console.log("right click")
    this.contextMenu.show(event, item, this.contextMenuOptions);
  }

  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    //console.log("right click")
    if (this.model.status != 'Cancelled')
      this.contextMenu.show(event, '', this.contextMainMenuOptions);
  }

  onOptionSelected(data: any): void {
    const option = data.option;
    const item = data.item;
    console.log('Option selected item:', item);
    // Handle the option action (edit/delete/etc.)
    switch (option.action) {
      case 'edit':
        // Handle edit action
        break;
      case 'delete':
        // Handle delete action
        break;

      case 'cancel':
        // Handle delete action
        this.cancelEntry(this.model.id);
        // , (updatedList) => {
        //   this.masterService.setIncomingDataList(updatedList);
        // });

        break;
      // Add more cases as needed
    }
  }

  cancelEntry(document_id: any) {

    this.alertService.showConfirm('Are you sure?', 'Do you want to cancel this entry?')
      .then((result) => {
        if (result.isConfirmed) {

          this.alertService.promptForDropdown(
            'Choose an option',
            'Please select from the dropdown:',
            ['System Date', 'Document Date'],
            'System Date'
          )
            .then((inputResult) => {
              if (inputResult.isConfirmed) {
                const comment = inputResult.value?.trim();

                if (!comment) {
                  this.alertService.showAlert('Error', 'Option is required to cancel.', 'error');
                  return;
                }

                this.alertService.promptForInput(
                  'Cancel Remarks',
                  'Please enter cancel remarks:'
                ).then((remarksResult) => {
                  if (remarksResult.isConfirmed) {
                    const cancel_remarks = remarksResult.value?.trim();

                    if (!cancel_remarks) {
                      this.alertService.showAlert('Error', 'Cancel remarks are required to cancel.', 'error');
                      return;
                    }

                    if (!document_id) {
                      this.toastr.success('Entry has been cancelled.', 'Success');
                    } else {
                      // Send comment and cancel_remarks to backend
                      this.apiService.post(`incomingpayments/cancelEntry/${document_id}`, { comment, cancel_remarks })
                        .subscribe(
                          data => {
                            if (data.status === 'success') {
                              this.toastr.success('Entry has been cancelled.', 'Success');
                              this.model.status = 'Cancelled';
                              this.model.cancel_remarks = cancel_remarks;
                              this.activeModal.close();
                              this.masterService.setIncomingDataList(data.data);
                            } else {
                              this.toastr.error(data.message, 'Warning');
                            }
                          },
                          error => {
                            this.toastr.error('Failed to cancel entry.', 'Error');
                            console.error('API Error:', error);
                          }
                        );
                    }
                  } else {
                    this.alertService.showAlert('Cancelled', 'Operation cancelled.', 'info');
                  }
                }).catch((err) => {
                  console.error('Prompt error:', err);
                  this.alertService.showAlert('Error', 'Unable to collect cancel remarks.', 'error');
                });
              } else {
                this.alertService.showAlert('Cancelled', 'Operation cancelled.', 'info');
              }
            })
            .catch((err) => {
              console.error('Prompt error:', err);
              this.alertService.showAlert('Error', 'Unable to collect comments.', 'error');
            });
        }
      });
  }

  getInvoiceByVendor(vendor_id) {
    this.apiService.get('incomingpayments/getInvoiceByVendor/' + vendor_id)
      .subscribe(
        data => {
          this.model.items = data.data;
      
        }
      );
  }

  getNextItem() {
    this.apiService.get('incomingpayments/getNextItem')
      .subscribe(
        data => {
          this.model.incoming_no = data.data;
        }
      );
  }
  getItemData(item_id: any) {
    this.apiService.get('incomingpayments/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          if (this.model.vendor && this.model.vendor.id) {
            this.model.customer_id = this.model.vendor.id;
          }
          this.updateCustomerOrderNo();
          if (this.model.items) {
            this.model.items.push({
              id: '',
              item_no: '',
              quantity: '',
              unit_price: '',
              cog_distr_rule: "",
              discount: 0.00,
              distr_rule: '',
              tax_code: '',
              total: '',
              uom_code: '',
              remarks: ''
            });
          }
        }
      );
  }

  updateCustomerOrderNo() {
    const orderNos = (this.model.items || [])
      .filter((item: any) => parseFloat(item.total_payment) > 0 && item.customer_order_no)
      .map((item: any) => item.customer_order_no);
    const uniqueOrderNos = [...new Set(orderNos)];
    this.model.customer_order_no = uniqueOrderNos.join(', ');
  }

 getDropdownData() {
    this.apiService.get('common/getDropdownData')
        .subscribe(
            data => {
                var dataList = data.data;
                this.payment_terms_list = dataList?.payment_terms_list;
                this.item_list = dataList?.item_list;
                this.branchshowroom_list = dataList?.branchshowroom_list || [];
                this.sales_emp_list = dataList?.sales_emp_list || [];
                this.company_list = dataList?.company_list || [];
                this.enable_branch = this.tabService?.getEnableBranch() || false;
            }
        );
}

  closeModal() {
    this.activeModal.close();
  }

  viewJournal(journal_id: any) {
    const modalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'xl'
    };
    const modalRef = this.mService.open(ViewjournalComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = journal_id;
  }
  viewCustomerDetails() {
    console.log("!this.model.customer_id", this.model.customer_id);
    
    if (!this.model.customer_id) {
        return;
    }

    const modalRef = this.mService.open(ViewpartnerComponent, {
        size: 'xl',
        backdrop: 'static',
        keyboard: false,
    });

    modalRef.componentInstance.title = 'View Business Partner';
    modalRef.componentInstance.itemId = this.model.customer_id;
  }

  getContactName(item_id: any): string {
    if (item_id != "") {
      const uom = this.model.vendor?.contactPersons.find(item => item.id == item_id);
      return uom ? uom.name : '';
    }
    else {
      return '';
    }

  }
}
