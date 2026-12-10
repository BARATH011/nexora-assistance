import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { formatDate } from '@angular/common';
import { AlertService } from 'src/app/_services/alert.service';
import { VieworderComponent } from 'src/app/purchase/orders/vieworder/vieworder.component';
import { AddenquiryComponent } from 'src/app/purchase/enquiry/addenquiry/addenquiry.component';
import { AddorderComponent } from 'src/app/purchase/orders/addorder/addorder.component';
import { ViewinvoiceComponent as ViewSalesInvoice } from 'src/app/sales/ar-invoice/viewinvoice/viewinvoice.component';
import { AddindentComponent } from 'src/app/purchase/indent/addindent/addindent.component';
import { ViewapprovalComponent } from './viewapproval/viewapproval.component';
import { LoadingService } from 'src/app/_services/loading.service';

@Component({
  selector: 'app-inbox',

  templateUrl: './inbox.component.html',
  styleUrl: './inbox.component.scss'
})
export class InboxComponent {

  buttonConfig = {
    name: 'Send Mail',
    onclickevent: () => this.sendMail()
  };
  rowBtnConfig =
    {
      Pending:
        [
          {
            name: 'View',
            class: 'label theme-bg4 text-white f-12 rounded-pill',
            onclick: (item: any) => this.viewItem(item)
          },
          // {
          //   name: 'Hold',
          //   class: 'label theme-bg2 text-white f-12 rounded-pill',

          //   onclick: (item: any) => this.saveItem(item, 'Hold')
          // },
        ],
      Hold:
        [
          {
            name: 'View',
            class: 'label theme-bg4 text-white f-12 rounded-pill',
            onclick: (item: any) => this.viewItem(item)
          },
        ],
      Approved:
        [
          {
            name: 'View',
            class: 'label theme-bg4 text-white f-12 rounded-pill',
            onclick: (item: any) => this.viewItem(item)
          },
        ],
      Rejected:
        [
          {

            name: 'View',
            class: 'label theme-bg4 text-white f-12 rounded-pill',
            onclick: (item: any) => this.viewItem(item)
          },
        ]
    };
  tableHeaders = [
    { key: 'document_type', display: 'Document Type' },
    { key: 'document_no', display: 'Document No', format: 'view', onclick: (item: any) => this.viewDocument(item) },
    { key: 'customer_code', display: 'Customer Code' },
    { key: 'customer_name', display: 'Customer Name' },
    { key: 'branch', display: 'Branch' },
    { key: 'document_date', display: 'Document Date', format: 'dateFormat' },
    { key: 'posting_date', display: 'Posting Date', format: 'dateFormat' },
    { key: 'initiator', display: 'Logged User' },
    { key: 'sales_employee', display: 'Sales Employee' },
    { key: 'doc_total', display: 'Total' },
    { key: 'status', display: 'Status' },
    { key: 'authorized_date', display: 'Authorized Date', format: 'dateFormat' },
    { key: 'comments', display: 'Comments' },
    { key: 'authorizer', display: 'Approved By' },
  ];

  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;
  statusList = [
    { label: 'Pending', value: 'Pending' },
    { label: 'Approved', value: 'Approved' },
    { label: 'Rejected', value: 'Rejected' },
  ];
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
  @Input() state: any;
  @Input('itemId') itemId!: number | String;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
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
    private loadingService: LoadingService
  ) { }

  ngOnInit() {
    let startDate = this.apiService.getStartOfMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    //this.getAll();
    this.masterService.getDataList().subscribe(dataList => {
      this.dataList = dataList;
      this.onFilterChanged(this.filter);
    });

    this.onFilterChanged(this.filter);
  }


  getAll() {
    this.loadingService.show();
    this.apiService.get('approvalinbox')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide();
        },
        error => {
          console.error('Error fetching data:', error);
          this.loadingService.hide();
        }
      );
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
  addNew() {
    //this.router.navigateByUrl('approval/stages/add');
    this.modalRef = this.modalService.showStaticModal('lg', 'Add Item', 'AddstageComponent');

  }
  viewItem(item: any) {
    //this.router.navigateByUrl('approval/stages/edit/'+item.id);
    this.modalRef = this.modalService.showStaticModal('lg', 'Approval Details', ViewapprovalComponent);
    this.modalRef.componentInstance.itemId = item.id;
    const popup = this.modalRef.componentInstance;   // ADDED: keep a reference to the popup

    // Reload the list only if an Approve/Reject was done inside the popup
    if (this.modalRef?.result) {
      this.modalRef.result.then(
        () => { if (popup?.statusChanged) { this.onFilterChanged(this.filter); } },   // closed normally
        () => { if (popup?.statusChanged) { this.onFilterChanged(this.filter); } }    // dismissed (X / backdrop / Esc)
      );
    }
  }
  viewDocument(item: any) {

    this.modalService.viewDocument(item.document_type, item.document_id);
    // const modalOptions = {
    //   keyboard: false,
    //   size: 'lg'
    // };

    // // Map document types to components
    // const componentMap = {
    //   'Sales Enquiry': VieworderComponent,
    //   'Sales Quotation': VieworderComponent,
    //   'Sales Orders': VieworderComponent,
    //   'Sales Delivery': VieworderComponent,
    //   'Sales Invoice': ViewSalesInvoice,
    //   'Sales Credit Memo': VieworderComponent,
    //   'Return Requiest': VieworderComponent,
    //   'Purchase Indent': AddindentComponent,
    //   'Purchase Enquiry': AddenquiryComponent,
    //   'Purchase Quotation': AddenquiryComponent,
    //   'Purchase Orders': AddorderComponent,

    //   'Purchase Receipt PO': AddenquiryComponent,
    //   'Purchase Invoice': AddenquiryComponent,
    //   'Purchase Credit Memo': AddenquiryComponent,
    //   'Purchase Return': AddenquiryComponent,
    // };

    // // Select the component based on the document type
    // const pageComponent = componentMap[item.document_type];

    // if (pageComponent) {
    //   const modalRef = this.mService.open(pageComponent, modalOptions);
    //   modalRef.componentInstance.modalRef = modalRef;
    //   modalRef.componentInstance.receipt_id = item.id;
    // } else {
    //   console.error('No component found for document type:', item.document_type);
    // }
  }

  cancelItem(item: any) {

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
          this.alertService.promptForInput('Enter comments', 'Please enter comments for this action:', '', false)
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
                        const currentFilter = this.getCurrentFilter(); // Assume this method gets the latest filter data
                        this.onFilterChanged(currentFilter);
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
    this.loadingService.show();
    this.apiService.post('approvalinbox/search', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
          this.filter = filters;
          this.loadingService.hide();
        },
        error => {
          console.error('Error fetching filtered data:', error);
          this.loadingService.hide();
        }
      );
  }



}
