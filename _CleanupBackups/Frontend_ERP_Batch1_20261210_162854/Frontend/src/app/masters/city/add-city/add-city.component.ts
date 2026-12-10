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
  selector: 'app-add-city',
  templateUrl: './add-city.component.html',
  styleUrls: ['./add-city.component.scss'],
})
export class AddCityComponent {
  title: any = 'Add City';

  model: any = {
    id: '',
    country_id: '',
    state_id: '',
    city_name: '',
    is_active: 1,
  };

  btnName = 'Save';
  loading = false;
  returnUrl: string | undefined;

  country_list: any[] = [];
  state_master_list: any[] = [];
  state_list: any[] = [];

  @Input() itemId: any = {
    id: '',
    country_id: '',
    state_id: '',
    city_name: '',
    is_active: 1,
  };

  @ViewChild('f') ngForm!: NgForm;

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
    if (this.itemId && this.itemId.id) {
      this.title = 'Edit City';
      this.btnName = 'Update';
      this.model = {
        id: this.itemId.id,
        country_id: this.itemId.country_id || '',
        state_id: this.itemId.state_id || '',
        city_name: this.itemId.city_name || '',
        is_active:
          this.itemId.is_active !== undefined ? this.itemId.is_active : 1,
      };
    } else {
      this.title = 'Add City';
      this.btnName = 'Save';
    }

    this.loadDropdownData();
  }

  loadDropdownData() {
    this.apiService.get('common/getDropdownData').subscribe(
      (res: any) => {
        console.log('Dropdown data response:', res);

        const dataList = res?.data || {};
        this.country_list = dataList.country_list || [];
        this.state_master_list = dataList.state_list || [];
        this.onCountryChange();
      },
      (error) => {
        console.error('Full error object:', error);

        if (error.status === 0) {
          this.toastr.error('Network error: Cannot connect to server', 'Error');
        } else if (error.status === 404) {
          this.toastr.error(
            'API endpoint not found: common/getDropdownData',
            'Error',
          );
        } else if (error.status === 500) {
          this.toastr.error('Server error. Please try again later.', 'Error');
        } else {
          this.toastr.error(
            error?.message || 'Error loading dropdown data',
            'Error',
          );
        }
      },
    );
  }

  onCountryChange() {
    this.state_list = this.state_master_list.filter(
      (item: any) => item.country_id == this.model.country_id,
    );

    if (!this.state_list.find((x: any) => x.id == this.model.state_id)) {
      this.model.state_id = '';
    }
  }

  send() {
    if (this.ngForm) {
      this.ngForm.onSubmit(undefined);
    }
  }

  saveCityFormsubmit(f: NgForm) {
    if (!f.valid) {
      this.toastr.error('Please fill all required fields', 'Error');
      return;
    }

    if (this.model.id) {
      this.updateItem(this.model);
    } else {
      this.saveItem(this.model);
    }
  }

  saveItem(model: any) {
    this.loading = true;

    this.apiService.post('city/add', model).subscribe(
      (data: any) => {
        this.loading = false;

        if (data.status === 'success') {
          this.toastr.success(data.message, 'Success');
          this.masterService.setCityDataList(data.data);
          this.activeModal.close('success');
        } else {
          this.toastr.error(data.message, 'Error');
        }
      },
      (error) => {
        this.loading = false;

        if (error.status === 0) {
          this.toastr.error('Network error: Cannot connect to server', 'Error');
        } else {
          this.toastr.error(error?.message || 'Error saving city', 'Error');
        }
      },
    );
  }

  updateItem(model: any) {
    this.loading = true;

    this.apiService.post('city/update/' + model.id, model).subscribe(
      (data: any) => {
        this.loading = false;

        if (data.status === 'success') {
          this.toastr.success(data.message, 'Success');
          this.masterService.setCityDataList(data.data);
          this.activeModal.close('success');
        } else {
          this.toastr.error(data.message, 'Error');
        }
      },
      (error) => {
        this.loading = false;

        if (error.status === 0) {
          this.toastr.error('Network error: Cannot connect to server', 'Error');
        } else {
          this.toastr.error(error?.message || 'Error updating city', 'Error');
        }
      },
    );
  }
}
