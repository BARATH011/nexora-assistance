import { ChangeDetectorRef, Component, input, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { AlertService } from 'src/app/_services/alert.service';

@Component({
  selector: 'app-viewapproval',

  templateUrl: './viewapproval.component.html',
  styleUrl: './viewapproval.component.scss'
})
export class ViewapprovalComponent {

  buttonConfig = {

  };
  rowBtnConfig =
    {

    };


  // selectedMessageHeader = [
  //   // {key:'id', display:'#' },
  //   { key: 'document_name', display: 'Document Name' },
  //   { key: 'document_no', display: 'Document No', format:'view', onclick: (item: any) => this.viewItem(item) },
  //   { key: 'document_date', display: 'Document Date', format:'dateFormat' },
  //   { key: 'total', display: 'Total' },
  //   { key: 'discount_percent', display: 'Discount %' },
  //   { key: 'tax', display: 'Tax' },
  // ]
  @Input() itemId: any = '';
  @Input() messageId: any = '';
  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;
  btnName: any = "Ok"
  title: any = "View Approval Message";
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
  statusChanged = false;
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
  ) { }

  ngOnInit() {
    this.openItem(this.itemId);
    if(this.messageId != '')
    this.openMessageItem(this.messageId);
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

  viewDocument(item: any) {
    let document_type = this.model.document_type

    this.modalService.viewDocument(document_type, item.document_id);

  }
  openMessageItem(msg_id: any) {
    this.apiService.get('messages/openMessage/' + msg_id)
      .subscribe(
        data => {
          console.log(data.data);
        }
      );
  }
  openItem(msg_id: any) {
    this.apiService.get('approvalinbox/' + msg_id)
      .subscribe(
        data => {

          this.model = data.data;

        });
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
                        this.statusChanged = true;
                        this.openItem(this.itemId);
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
    this.activeModal.close(this.statusChanged);
  }


}
