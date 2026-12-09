import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal,NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { AlertService } from 'src/app/_services/alert.service';
import { ViewapprovalComponent } from 'src/app/approval/inbox/viewapproval/viewapproval.component';
import { TabService } from 'src/app/_services/tab.service';
import { AddenquiryComponent } from 'src/app/sales/enquiry/addenquiry/addenquiry.component';
import { AddServiceCallComponent } from 'src/app/service/service-call/add-service-call/add-service-call.component';
import { AdditemComponent } from 'src/app/masters/items/additem/additem.component';

@Component({
  selector: 'app-viewmsg',

  templateUrl: './viewmsg.component.html',
  styleUrl: './viewmsg.component.scss'
})
export class ViewmsgComponent {


  buttonConfig = {

  };
  rowBtnConfig =
    {

    };


  selectedMessageHeader = [
    // {key:'id', display:'#' },
    { key: 'document_name', display: 'Document Name' },
    { key: 'document_no', display: 'Document No', format: 'view', onclick: (item: any) => this.viewItem(item) },
    { key: 'document_date', display: 'Document Date', format: 'dateFormat' },
    { key: 'total', display: 'Total' },
    { key: 'discount_percent', display: 'Discount %' },
    { key: 'tax', display: 'Tax' },
  ]
  @Input() itemId: any = '';
  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;
  btnName: any = "Ok"
  title: any = "View Message";
  filter: any = {
    search_based_on: '',
    search: '',
    startDate: '',
    endDate: '',
    status: 'All',
    currentPage: 1,
    totalPage: 1
  };
  current_date: any;
  selectedMessage: any = [];
  model: any = {};
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private mService: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private alertService: AlertService,
    private masterService: MasterdataService,
    public activeModal: NgbActiveModal,
    private tabService: TabService,
  ) { }

  ngOnInit() {
    this.openItem(this.itemId);
  }


  getAll() {
    this.apiService.get('messages')
      .subscribe(
        data => {
          //  console.log(data.message);
          this.dataList = data.data;

          // console.log('this.dataList:'+JSON.stringify(this.dataList));
        });
  }
  sendMail() {
    let to = "balamca7@gmail.com";
    let subject = "Test message";
    let text = "Test message text";
    let html = "<div>Test message</div>";
    this.apiService.post('send-email', { to, subject, text, html })
      .subscribe(
        data => {
          //  console.log(data.message);
          this.dataList = data.data;
          // console.log('this.dataList:'+JSON.stringify(this.dataList));
        });
  }

  viewItem(item: any) {
    let document_type = this.model.document_type

    this.modalService.viewDocument(document_type, item.document_id);

  }

  openItem(msg_id: any) {
    this.apiService.get('messages/openMessage/' + msg_id)
      .subscribe(
        data => {
          console.log(data.data);
          this.model = data.data;
          // new console
          console.log('document_type:', this.model.document_type); 
          console.log('document_ids:', this.model.document_ids);

          if (this.model.message_type == 'Alert' && this.model.document_type == 'Items') {
            this.selectedMessage = JSON.parse(this.model?.document_details);
            this.selectedMessageHeader = [
              // {key:'id', display:'#' },
              { key: 'item_no', display: 'Item No', format: 'view', onclick: (item: any) => this.viewItem(item) },
              { key: 'item_name', display: 'Item Name' },
              { key: 'stock', display: 'Stock' },
            ]
          }
          if (this.model.message_type == 'Alert' && this.model.document_type == 'Vehicle') {
            this.selectedMessage = JSON.parse(this.model?.document_details);
            this.selectedMessageHeader = [
              // {key:'id', display:'#' },
              { key: 'item_no', display: 'Vechicle No', format: 'view', onclick: (item: any) => this.viewItem(item) },
              { key: 'vehicle_name', display: 'Vehicle Name' },
              { key: 'certificate_name', display: 'Certificate Name' },
              { key: 'certificate_no', display: 'Certificate No' },
              { key: 'end_date', display: 'Expiry Date', format: 'dateFormat' },
            ]
          }
          else if (this.model.message_type == 'Alert' && this.model.document_type == '') {
            this.selectedMessage = this.model?.documents;
            this.selectedMessageHeader = [
              // {key:'id', display:'#' },
              { key: 'document_name', display: 'Document Name' },
              { key: 'document_no', display: 'Document No', format: 'view', onclick: (item: any) => this.viewItem(item) },
              { key: 'document_date', display: 'Document Date', format: 'dateFormat' },
              { key: 'total', display: 'Total' },
              { key: 'discount_percent', display: 'Discount %' },
              { key: 'tax', display: 'Tax' },
            ]
          }
        });
  }
  viewApprovalItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('lg', 'View Item', ViewapprovalComponent);
    this.modalRef.componentInstance.itemId = item.document_ids;
  }
  deleteItem(item: any): void {
    let item_id = item.id;
    this.apiService.get('purchaseinvoice/delete/' + item_id)
      .subscribe(
        data => {
          this.toastr.success(data.message, 'Success');
          // Optionally handle successful deletion here
          console.log('Purchase enquiry successfully deleted:', data);
          this.dataList = data.data;
          // Remove the item from the array
          // this.dataList.splice(index, 1);
          // Ensure change detection picks up the change
          this.dataList = [...this.dataList];
        },
        error => {
          // Handle error scenario
          console.error('Error deleting item:', error);
        }
      );
  }

  saveItem(item: any, status: string): void {
    const itemId = item.id;

    // Show confirmation dialog with user input for comments
    this.alertService.showConfirm('Are you sure?', `Do you want to ${status} this record?`)
      .then((result) => {
        if (result.isConfirmed) {
          // Prompt the user for comments
          this.alertService.promptForInput('Enter comments', 'Please enter comments for this action:')
            .then((inputResult) => {
              if (inputResult.isConfirmed) {
                //const comments = inputResult.inputValue || 'No comments'; // Default to 'No comments' if input is empty
                const comments = inputResult.value;

                if (comments && comments.trim() !== '') {
                  // Proceed with the comments
                  console.log('User comments:', comments);
                  // Make the API call to update the item
                  this.apiService.post(`approvalinbox/updateApprovalItem/${itemId}`, { status, comments })
                    .subscribe(
                      (data) => {
                        // Handle successful response
                        this.toastr.success(data.message, 'Success');
                        this.alertService.showAlert('Success', data.message, 'success');

                        // Update the UI or data as needed
                        // const currentFilter = this.getCurrentFilter(); // Assume this method gets the latest filter data
                        // this.onFilterChanged(currentFilter);
                      },
                      (error) => {
                        // Handle error scenario
                        console.error('Error updating item:', error);
                        this.alertService.showAlert('Error', 'There was an issue updating the record. Please try again.', 'error');
                      }
                    );
                } else {
                  // Handle the case where no comments were provided
                  console.log('No comments provided');
                  this.alertService.showAlert('Error', 'Comments are required!', 'error');
                }

              } else if (inputResult.isDismissed) {
                // Handle case where the user dismisses the input prompt
                this.alertService.showAlert('Cancelled', 'Operation cancelled. No comments were submitted.', 'info');
              }
            })
            .catch((err) => {
              // Handle any errors from the promptForInput service
              console.error('Error displaying input prompt:', err);
              this.alertService.showAlert('Error', 'There was an issue displaying the input prompt. Please try again.', 'error');
            });
        } else if (result.isDismissed) {
          // Handle case where the confirmation dialog is dismissed
          this.alertService.showAlert('Cancelled', 'Operation cancelled. Your record is safe.', 'info');
        }
      })
      .catch((err) => {
        // Handle any errors from the showConfirm service
        console.error('Error displaying confirmation:', err);
        this.alertService.showAlert('Error', 'There was an issue displaying the confirmation dialog. Please try again.', 'error');
      });
  }

  getCurrentFilter(): any {
    // Implement the logic to return the current filter data
    return this.filter; // Adjust this if necessary
  }

  onFilterChanged(filters: any): void {

    this.apiService.post('messages/search', filters)
      .subscribe(
        data => {
          //  console.log(data.message);
          this.dataList = data.data;
          this.filter = filters;
        });

  }
  closeModel() {
    this.activeModal.close();
  }

editItem(item: any): void {
  const documentType = item.document_type;
  const documentId = item.document_ids;

  if (documentId) {
    this.navigateToEditPage(documentType, documentId); 
  } else {
    const match = item.message?.match(/[A-Z]{2,}\/\d{2}\/\d{4}/);
    const enquiryNo = match ? match[0] : null;

    if (!enquiryNo) {
      this.toastr.warning('No document linked to this message.', 'Warning');
      return;
    }

    const encoded = encodeURIComponent(enquiryNo);
    this.apiService.get(`salesenquiry/getByEnquiryNo?enquiry_no=${encoded}`)
      .subscribe(
        data => {
          const docId = data.data?.id;
          if (docId) {
            this.navigateToEditPage(documentType, docId);
          } else {
            this.toastr.warning('Document not found.', 'Warning');
          }
        },
        error => {
          this.toastr.error('Error fetching document.', 'Error');
        }
      );
  }
}

private downloadSpareItemsPDF(serviceCallId: any) {
  this.apiService.post('common/generateSpareItemsPDF', { document_id: Number(serviceCallId) }, { responseType: 'blob' })
    .subscribe({
      next: (response: any) => {
        const blob = new Blob([response], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `spare-items-${serviceCallId}.pdf`;
        link.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => {
        this.toastr.error('Failed to generate Spare Items PDF', 'Error');
      }
    });
}
private downloadSpareDeliveryPDF(deliveryId: any) {
  this.apiService.post('common/generateSpareDeliveryNotificationPDF', { document_id: Number(deliveryId) }, { responseType: 'blob' })
    .subscribe({
      next: (response: any) => {
        const blob = new Blob([response], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `spare-delivery-${deliveryId}.pdf`;
        link.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => {
        this.toastr.error('Failed to generate Spare Delivery PDF', 'Error');
      }
    });
}
private openServiceCallView(serviceCallId: any) {
  const modalOptions: NgbModalOptions = {
    keyboard: false,
    backdrop: 'static',
    size: 'xl'
  };
  const modalRef = this.mService.open(AddServiceCallComponent, modalOptions);

  modalRef.componentInstance.modalRef = modalRef;
  modalRef.componentInstance.viewMode = true;
  modalRef.componentInstance.title = 'View CSR';
  modalRef.componentInstance.itemId = Number(serviceCallId);
}
private openItemInventoryTab(documentId: string) {
  // documentId is formatted as "item_id_warehouse_id" for low-stock alerts
  const itemId = documentId.split('_')[0];

  const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
  const modalRef = this.mService.open(AdditemComponent, modalOptions);
  modalRef.componentInstance.modalRef = modalRef;
  modalRef.componentInstance.itemId = Number(itemId);
  modalRef.componentInstance.activeNavId = 4; // Inventory tab
}

navigateToEditPage(documentType: string, documentId: any): void {
  switch (documentType) {
    case 'Sales Enquiry':
      this.tabService.changeMenuType(
        'Edit Sales Enquiry',
        AddenquiryComponent,
        'sales/enquiry/edit/' + documentId,
        documentId,
        0
      );
      this.activeModal.close();
      break;
    case 'Purchase Enquiry':
      break;
    case 'Spare Items':
      this.downloadSpareItemsPDF(documentId);
      break;
    case 'Spare Delivery':
      this.downloadSpareDeliveryPDF(documentId);
      break;
    case 'Item Warehouse': {
      const itemId = Number(String(documentId).split('_')[0]);
      const ITEMS_MENU_ID = 14;

      this.tabService.changeMenuType(
        'Edit Items / Material',
        AdditemComponent,
        'masters/items/edit/' + itemId,
        itemId,
        ITEMS_MENU_ID,
      );
      this.activeModal.close();
      break;
    }
    default:
      this.toastr.warning('Edit page not configured for: ' + documentType, 'Warning');
      break;
  }
}

}
