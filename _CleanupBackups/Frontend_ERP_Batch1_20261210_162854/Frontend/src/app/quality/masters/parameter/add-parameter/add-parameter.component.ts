

import { ChangeDetectorRef, Component, Input, NgZone, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { NgForm } from '@angular/forms';

import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-add-parameter',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-parameter.component.html',
  styleUrl: './add-parameter.component.scss'
})
export class AddParameterComponent {
  title: string = 'Add Parameter';
  model: any = {
    id: null,
    code: '',
    parameter_type: '',
    category: '',
    parameter_name: '',
    uom_id: null,  // Changed from uom to uom_id
    remarks: '',
    is_active: true
  };
  btnName: string = 'Save';
  loading: boolean = false;
  
  @Input() menuId!: number;
  @Input() itemId: any = { id: '' };
  @ViewChild('f') ngForm: NgForm;

  parameterTypeList: any[] = [];
  categoryList: any[] = []; 
  uomList: any[] = []; 
  dropdownsLoaded: boolean = false; 

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private apiService: ApiService,
    private modalService: ModalService,
    private toastr: ToastrService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private masterService: MasterdataService,
    private modalRef: NgbModal
  ) {}

  ngOnInit() {
    this.getDropdownData().then(() => {
      // After dropdowns are loaded, initialize the component
      if (this.itemId?.id) {
        this.title = 'Edit Parameter';
        this.btnName = 'Update';
        this.getItemData(this.itemId.id);
      } else {
        this.title = 'Add Parameter';
        this.btnName = 'Save';
        this.getNextCode();
      }
    });
  }

  send() {
    this.ngForm.onSubmit(undefined);
  }

  saveFormSubmit(f: NgForm) {
    if (f.valid) {
      // Ensure uom_id is number
      const payload = {
        ...this.model,
        uom_id: this.model.uom_id ? parseInt(this.model.uom_id) : null
      };
      
      if (payload.id) {
        this.updateItem(payload);
      } else {
        this.saveItem(payload);
      }
    }
  }

  getItemData(id: number) {
    this.loading = true;
    this.apiService.get(`parameter/${id}`).subscribe({
      next: (res) => {
        this.model = {
          ...res.data,
          // Ensure uom_id is set correctly
          uom_id: res.data.uom_id ? res.data.uom_id.toString() : null
        };
        this.loading = false;
        
        // Force UI update
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.toastr.error('Failed to fetch parameter data', 'Error');
        this.loading = false;
      }
    });
  }

  getNextCode() {
    this.apiService.get('parameter/getNextItem').subscribe({
      next: (res) => {
        this.model.code = res.data;
        this.model.is_active = true;
      },
      error: (err) => {
        this.toastr.error('Failed to get next parameter code', 'Error');
      }
    });
  }

  saveItem(model: any) {
    this.loading = true;
    this.apiService.post('parameter/add', model).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.status === 'success') {
          this.toastr.success(res.message, 'Success');
          this.masterService.setDataList(res.data);
          this.modalService.close();
        } else {
          this.toastr.error(res.message, 'Error');
        }
      },
      error: (err) => {
        this.loading = false;
        this.toastr.error('Failed to save parameter', 'Error');
      }
    });
  }

  updateItem(model: any) {
    this.loading = true;
    this.apiService.post(`parameter/update/${model.id}`, model).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.status === 'success') {
          this.toastr.success(res.message, 'Success');
          this.masterService.setDataList(res.data);
          this.modalService.close();
        } else {
          this.toastr.error(res.message, 'Error');
        }
      },
      error: (err) => {
        this.loading = false;
        this.toastr.error('Failed to update parameter', 'Error');
      }
    });
  }

  getDropdownData(): Promise<void> {
    return new Promise((resolve) => {
      this.apiService.get('common/getDropdownData').subscribe({
        next: (data) => {
          const dataList = data.data;
          this.categoryList = dataList?.category_list || [];
          this.uomList = dataList?.uom_group_list || [];
          this.parameterTypeList = dataList?.parameter_type_list || [];
          this.dropdownsLoaded = true;
          resolve();
        },
        error: (err) => {
          this.toastr.error('Failed to load dropdown data', 'Error');
          this.dropdownsLoaded = true;
          resolve();
        }
      });
    });
  }
}