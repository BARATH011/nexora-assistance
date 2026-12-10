import { Component, Input, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { UserAccessService } from 'src/app/_services/user-access.service';

@Component({
  selector: 'app-add-enquiry-product-code',
  templateUrl: './add-enquiry-product-code.component.html',
  styleUrl: './add-enquiry-product-code.component.scss',
})
export class AddEnquiryProductCodeComponent {
  title: any = 'Add Enquiry Product Code';
  model: any = {
    id: '',
    enquiry_product_code: '',
    enquiry_product_name: '',
    is_active: 1,
  };
  btnName = 'Save';
  loading = false;
  returnUrl: string | undefined;

  @Input() branchList: any[];
  @Input() itemId: any = {
    id: '',
    enquiry_product_code: '',
    enquiry_product_name: '',
    is_active: 1,
  };

  branchComonent: any;
  @ViewChild('f') ngForm: NgForm;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    public activeModal: NgbActiveModal,
    private userAccessService: UserAccessService,
  ) {}

  ngOnInit() {
    console.log('enquiryProductCodeId received:', this.itemId);

    if (
      this.itemId &&
      this.itemId.id &&
      this.itemId.id !== '' &&
      this.itemId.id !== 0 &&
      this.itemId.id !== null
    ) {
      this.title = 'Edit Enquiry Product Code';
      this.btnName = 'Update';
      this.model = {
        id: this.itemId.id,
        enquiry_product_code: this.itemId.enquiry_product_code || '',
        enquiry_product_name: this.itemId.enquiry_product_name || '',
        is_active:
          this.itemId.is_active !== undefined ? this.itemId.is_active : 1,
      };
      console.log('Edit mode - model:', this.model);
    } else {
      this.title = 'Add Enquiry Product Code';
      this.btnName = 'Save';
      this.model = {
        id: '',
        enquiry_product_code: '',
        enquiry_product_name: '',
        is_active: 1,
      };
      console.log('Add mode - model reset');
    }
  }

  send() {
    this.ngForm.onSubmit(undefined);
  }

  saveEnquiryProductCodeFormsubmit(f: NgForm) {
    if (!f.valid) {
      this.toastr.error('Please fill all required fields', 'Error');
      return;
    }

    const dataModel = this.model;
    console.log('Submitting dataModel:', dataModel);

    const itemId = dataModel.id;
    if (
      itemId &&
      itemId !== '' &&
      itemId !== 0 &&
      itemId !== null &&
      itemId !== 'null'
    ) {
      console.log('Updating item with ID:', itemId);
      this.updateItem(dataModel);
    } else {
      console.log('Creating new item');
      this.saveItem(dataModel);
    }
  }

  saveItem(model: any) {
    if (model.id === '' || model.id === null || model.id === 'null') {
      delete model.id;
    }

    this.loading = true;
    this.apiService.post('enquiry-product-code/add', model).subscribe(
      (data: any) => {
        this.loading = false;
        if (data.status == 'success') {
          this.toastr.success(data.message, 'Success');
          this.masterService.setEnquiryProductCodeDataList(data.data);
          this.activeModal.close('success');
        } else {
          this.toastr.error(data.message, 'Error');
        }
      },
      (error) => {
        this.loading = false;
        this.toastr.error(
          error.message || 'Error saving enquiry product code',
          'Error',
        );
        console.error('Error saving enquiry product code:', error);
      },
    );
  }

  updateItem(model: any) {
    const itemId = model.id;
    if (!itemId || itemId === '') {
      this.toastr.error('Invalid enquiry product code ID', 'Error');
      return;
    }

    this.loading = true;
    this.apiService
      .post('enquiry-product-code/update/' + itemId, model)
      .subscribe(
        (data: any) => {
          this.loading = false;
          if (data.status == 'success') {
            this.toastr.success(data.message, 'Success');
            this.masterService.setEnquiryProductCodeDataList(data.data);
            this.activeModal.close('success');
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        (error) => {
          this.loading = false;
          this.toastr.error(
            error.message || 'Error updating enquiry product code',
            'Error',
          );
          console.error('Error updating enquiry product code:', error);
        },
      );
  }
}
