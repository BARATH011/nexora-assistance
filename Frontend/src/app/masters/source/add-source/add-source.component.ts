// import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
// import { NgForm } from '@angular/forms';
// import { ActivatedRoute, Router } from '@angular/router';
// import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
// import { ToastrService } from 'ngx-toastr';
// import { ApiService } from 'src/app/_services/api.service';
// import { MasterdataService } from 'src/app/_services/masterdata.service';
// import { ModalService } from 'src/app/_services/modal.service';
// import { UserAccessService } from 'src/app/_services/user-access.service';

// @Component({
//   selector: 'app-add-source',
//   // standalone: true,
//   // imports: [],
//   templateUrl: './add-source.component.html',
//   styleUrl: './add-source.component.scss'
// })
// export class AddSourceComponent {

//   title: any = "Add Source";
//   model: any = {
//     id: '',
//     source_code: '',
//     source: '',
//     is_active: 1
//   };
//   btnName = "Save";
//   loading = false;
//   returnUrl: string | undefined;
//   @Input() branchList: any[];
//   @Input() itemId: any = {
//     id: '',
//     source_code: '',
//     source: '',
//     is_active: 1
//   };

//   branchComonent: any;
//   @ViewChild('f') ngForm: NgForm;

//   constructor(
//     private route: ActivatedRoute,
//     private router: Router,
//     private modalService: ModalService,
//     private apiService: ApiService,
//     private toastr: ToastrService,
//     private masterService: MasterdataService,
//     public activeModal: NgbActiveModal,
//     private userAccessService: UserAccessService
//   ) { }

//   ngOnInit() {
//     console.log("sourceId:", this.itemId);
//     if (this.itemId?.id == "" || !this.itemId?.id) {
//       this.title = "Add Source";
//       this.btnName = "Save";
//     }
//     else {
//       this.title = "Edit Source";
//       this.btnName = "Update";
//     }
//     this.model = this.itemId;
//   }
  
//   send() { 
//     this.ngForm.onSubmit(undefined); 
//   }
  
//   saveSourceFormsubmit(f: NgForm) {
//     let dataModel = this.model;
//     console.log("dataModel:", dataModel);
//     let itemId = this.model.id;
//     if (itemId == "" || !itemId) {
//       this.saveItem(dataModel);
//     }
//     else {
//       this.updateItem(dataModel);
//     }
//   }

//   saveItem(model: any) {
//     this.apiService.post('source/add', model)
//       .subscribe(
//         data => {
//           if (data.status == "success") {
//             this.toastr.success(data.message, 'Success');
//             this.masterService.setSourceDataList(data.data);
//             this.activeModal.close();
//           }
//           else {
//             this.toastr.error(data.message, 'Error');
//           }
//         });
//   }

//   updateItem(model: any) {
//     let itemId = model.id;
//     this.apiService.post('source/update/' + itemId, model)
//       .subscribe(
//         data => {
//           if (data.status == "success") {
//             this.toastr.success(data.message, 'Success');
//             this.masterService.setSourceDataList(data.data);
//             this.activeModal.close();
//           } else {
//             this.toastr.error(data.message, 'Error');
//           }
//         });
//   }
// }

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
  selector: 'app-add-source',
  // standalone: true,
  // imports: [],
  templateUrl: './add-source.component.html',
  styleUrl: './add-source.component.scss'
})
export class AddSourceComponent {

  title: any = "Add Source";
  model: any = {
    id: '',
    source_code: '',
    source: '',
    is_active: 1
  };
  btnName = "Save";
  loading = false;
  returnUrl: string | undefined;
  @Input() branchList: any[];
  @Input() itemId: any = {
    id: '',
    source_code: '',
    source: '',
    is_active: 1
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
    private userAccessService: UserAccessService
  ) { }

  ngOnInit() {
    console.log("sourceId received:", this.itemId);
    
    // Check if we have a valid id for edit mode
    if (this.itemId && this.itemId.id && this.itemId.id !== "" && this.itemId.id !== 0 && this.itemId.id !== null) {
      this.title = "Edit Source";
      this.btnName = "Update";
      // Create a deep copy of the itemId to avoid reference issues
      this.model = {
        id: this.itemId.id,
        source_code: this.itemId.source_code || '',
        source: this.itemId.source || '',
        is_active: this.itemId.is_active !== undefined ? this.itemId.is_active : 1
      };
      console.log("Edit mode - model:", this.model);
    } else {
      this.title = "Add Source";
      this.btnName = "Save";
      // Reset model for add mode
      this.model = {
        id: '',
        source_code: '',
        source: '',
        is_active: 1
      };
      console.log("Add mode - model reset");
    }
  }
  
  send() { 
    this.ngForm.onSubmit(undefined); 
  }
  
  saveSourceFormsubmit(f: NgForm) {
    if (!f.valid) {
      this.toastr.error('Please fill all required fields', 'Error');
      return;
    }
    
    let dataModel = this.model;
    console.log("Submitting dataModel:", dataModel);
    
    // Check if we're in edit mode (has valid id)
    let itemId = dataModel.id;
    if (itemId && itemId !== "" && itemId !== 0 && itemId !== null && itemId !== 'null') {
      console.log("Updating item with ID:", itemId);
      this.updateItem(dataModel);
    } else {
      console.log("Creating new item");
      this.saveItem(dataModel);
    }
  }

  saveItem(model: any) {
    // Remove id if it exists and is empty
    if (model.id === '' || model.id === null || model.id === 'null') {
      delete model.id;
    }
    
    this.loading = true;
    this.apiService.post('source/add', model)
      .subscribe(
        data => {
          this.loading = false;
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setSourceDataList(data.data);
            this.activeModal.close('success');
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error => {
          this.loading = false;
          this.toastr.error(error.message || 'Error saving source', 'Error');
          console.error('Error saving source:', error);
        });
  }

  updateItem(model: any) {
    let itemId = model.id;
    if (!itemId || itemId === '') {
      this.toastr.error('Invalid source ID', 'Error');
      return;
    }
    
    this.loading = true;
    this.apiService.post('source/update/' + itemId, model)
      .subscribe(
        data => {
          this.loading = false;
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setSourceDataList(data.data);
            this.activeModal.close('success');
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error => {
          this.loading = false;
          this.toastr.error(error.message || 'Error updating source', 'Error');
          console.error('Error updating source:', error);
        });
  }
}