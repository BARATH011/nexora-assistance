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
import { ViewmsgComponent } from './viewmsg/viewmsg.component';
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
  rowBtnConfig = [
    {
      name: 'View',
      class: 'label theme-bg4 text-white f-12 rounded-pill',
      //onclick: (item: any) => this.viewItem(item)
    },
  ]
      tableHeaders =[
        // {key:'id', display:'#' },
        { key: 'from_user_name', display: 'From' },
        { key: 'subject', display: 'Subject' },
     
        { key: 'created_at', display: 'Date', format:'dateFormat', dateFormat: 'MM/dd/yyyy HH:mm:ss' },
        { key: 'is_read', display: 'Status', condition: (item) => item.is_read == 0 ? 'Unread':'read' }
        //{ key: 'status', display: 'Status', condition: (item) => item.status == 'Pending' ? '<i class="feather icon-mail"></i>' : 'Inactive' },

      ];

      selectedMessageHeader = [
        // {key:'id', display:'#' },
        { key: 'document_name', display: 'Document Name' },
        { key: 'document_no', display: 'Document No', format:'view', onclick: (item: any) => this.viewItem(item) },
        
        { key: 'document_date', display: 'Document Date', format:'dateFormat' },
      ]

      loading = false;
      returnUrl: string | undefined;
      dataList: any = [];
      modalRef: any;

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
//  @Input() state: any;
//   @Input('itemId') itemId!: number | String;
//   @Input('tabId') tabId!: number;
//   @Input('tabFlg') tabFlg!: number;
 @Input() state: any;
  @Input('itemId') itemId!: number;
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
        
        this.loadingService.show(); 
      
        this.masterService.getDataList().subscribe(dataList => {
          this.dataList = dataList;
          this.onFilterChanged(this.filter);
          this.loadingService.hide();
        }, () => this.loadingService.hide()); 
      }
      


      getAll() {
        this.loadingService.show();
        this.apiService.get('messages').subscribe(
          data => {
            this.dataList = data.data;
            this.loadingService.hide();
          },
          () => this.loadingService.hide()
        );
      }
      
      sendMail(){
        let to = "balamca7@gmail.com";
        let subject = "Test message";
        let text = "Test message text";
        let html = "<div>Test message</div>";
        this.apiService.post('send-email', {to, subject, text, html})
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
  editItem(item: any) {
   
        //this.router.navigateByUrl('approval/stages/edit/'+item.id);
        this.modalRef = this.modalService.showStaticModal('lg', 'Edit Item', ViewmsgComponent);
        this.modalRef.componentInstance.itemId = item;

      }
      viewItem(item: any) {
        this.modalRef = this.modalService.showStaticModal('lg', 'View Item', ViewmsgComponent);
        this.modalRef.componentInstance.itemId = item;

       // this.modalService.viewDocument(item.document_type, item.document_id);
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

      rowClickedEvent(item:any)
      {
        
        this.editItem(item.id);
        // this.apiService.get('messages/openMessage/'+ item.id)
        // .subscribe(
        //   data => { 
        //     //  console.log(data.message);
        //     this.selectedMessage = data.data;
        //    // this.filter = filters;
        //   });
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
              this.alertService.promptForInput('Enter comments', 'Please enter comments for this action:')
                .then((inputResult) => {
                  if (inputResult.isConfirmed) {
                    //const comments = inputResult.inputValue || 'No comments'; // Default to 'No comments' if input is empty
                    const comments = inputResult.value;
      
      if (comments && comments.trim() !== '') {
        // Proceed with the comments
        console.log('User comments:', comments);
         // Make the API call to update the item
         this.apiService.post(`messages/updateApprovalItem/${itemId}`, { status, comments })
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

        this.apiService.post('messages/search', filters)
          .subscribe(
            data => {
              //  console.log(data.message);
              this.dataList = data.data;
              this.filter = filters;
            });

      }
 

    }
