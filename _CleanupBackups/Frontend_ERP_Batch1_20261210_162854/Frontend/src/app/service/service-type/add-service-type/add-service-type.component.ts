import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { UserAccessService } from 'src/app/_services/user-access.service';

@Component({
  selector: 'app-add-service-type',
  templateUrl: './add-service-type.component.html',
  styleUrls: ['./add-service-type.component.scss']
})
export class AddServiceTypeComponent {

  title: any = "Add Contract Type";
  model: any = {
    id: '',
    type_code: '',
    service_type_name: '',
    is_active: 1
  };
  btnName = "Save";
  loading = false;
  returnUrl: string | undefined;
  
  @Input() itemId: any = {
    id: '',
    type_code: '',
    service_type_name: '',
    is_active: 1
  };

  @ViewChild('f') ngForm: NgForm;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    public activeModal: NgbActiveModal,
    private userAccessService: UserAccessService
  ) { }

  ngOnInit() {
    console.log("contract type ID:", this.itemId);
    
    // Check if we're in edit mode
    if (this.itemId?.id && this.itemId.id !== "") {
      this.title = "Edit Contract Type";
      this.btnName = "Update";
      
      // If the full item object is passed
      if (this.itemId && typeof this.itemId === 'object') {
        this.model = { ...this.itemId };
      }
      // If only ID is passed, fetch the data
      else if (typeof this.itemId === 'number' || typeof this.itemId === 'string') {
        this.getItemById(this.itemId);
      }
    } else {
      this.title = "Add Contract Type";
      this.btnName = "Save";
      this.model = {
        id: '',
        type_code: '',
        service_type_name: '',
        is_active: 1
      };
    }
  }

  /**
   * Fetch item by ID if only ID is provided
   */
  getItemById(id: any) {
    this.loading = true;
    this.apiService.get('service-type/' + id)
      .subscribe(
        (data: any) => {
          if (data.status === "success") {
            this.model = data.data;
          } else {
            this.toastr.error('Failed to load contract type data', 'Error');
          }
          this.loading = false;
        },
        error => {
          console.error('Error fetching contract type:', error);
          this.toastr.error('Error loading contract type data', 'Error');
          this.loading = false;
        }
      );
  }

  send() { 
    this.ngForm.onSubmit(undefined); 
  }

  saveServiceTypeFormsubmit(f: NgForm) {
    let dataModel = this.model;
    console.log("dataModel:", dataModel);
    let itemId = this.model.id;
    
    if (itemId == "" || !itemId) {
      this.saveItem(dataModel);
    }
    else {
      this.updateItem(dataModel);
    }
  }

  saveItem(model: any) {
    this.loading = true;
    this.apiService.post('service-type/add', model)
      .subscribe(
        (data: any) => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            // Emit or update master data if needed
            // this.masterService.setServiceTypeDataList(data.data);
            this.activeModal.close({ status: 'success', data: data.data });
          }
          else {
            this.toastr.error(data.message, 'Error');
          }
          this.loading = false;
        },
        error => {
          console.error('Error saving contract type:', error);
          this.toastr.error('Error saving contract type', 'Error');
          this.loading = false;
        }
      );
  }

  updateItem(model: any) {
    this.loading = true;
    let itemId = model.id;
    this.apiService.post('service-type/update/' + itemId, model)
      .subscribe(
        (data: any) => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            // Emit or update master data if needed
            // this.masterService.setServiceTypeDataList(data.data);
            this.activeModal.close({ status: 'success', data: data.data });
          } else {
            this.toastr.error(data.message, 'Error');
          }
          this.loading = false;
        },
        error => {
          console.error('Error updating contract type:', error);
          this.toastr.error('Error updating contract type', 'Error');
          this.loading = false;
        }
      );
  }

  onCheckboxChange(event: any) {
    this.model.is_active = event.target.checked ? 1 : 0;
  }
}