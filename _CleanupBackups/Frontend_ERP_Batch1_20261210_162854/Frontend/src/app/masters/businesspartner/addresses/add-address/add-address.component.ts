import {
  AfterViewInit,
  Component,
  EventEmitter,
  Input,
  Output,
  ViewChild,
} from '@angular/core';
import { NgForm } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';

@Component({
  selector: 'app-add-address',
  templateUrl: './add-address.component.html',
  styleUrl: './add-address.component.scss',
})
export class AddAddressComponent implements AfterViewInit {
  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
  @Output() addBothAddresses: EventEmitter<any> = new EventEmitter<any>();

  @Input('title') title: any;
  @Input() itemId: any = { id: '', name: '' };
  @ViewChild('f') ngForm!: NgForm;

  // Add loading property
  loading = false;

  model: any = {
    id: '',
    address_type: '',
    address: '',
    country_id: null,
    state_id: null,
    city_id: null,
    zip_code: '',
    same_for_other: false,
  };

  country_list: any[] = [];
  state_list: any[] = [];
  city_list: any[] = [];
  all_state_list: any[] = [];
  all_city_list: any[] = [];

  editMode = false;
  btnName!: string;
  title_name: any;

  constructor(
    private apiService: ApiService,
    public activeModal: NgbActiveModal,
  ) {}

  ngOnInit() {
    this.model = { ...this.itemId };
    this.title_name = (this.itemId?.id ? 'Edit ' : 'Add ') + this.title;

    if (this.title == 'Billing Address') {
      this.model.address_type = 'billing_address';
    } else if (this.title == 'Shipping Address') {
      this.model.address_type = 'shipping_address';
    }

    this.btnName = this.itemId?.id ? 'Update' : 'Save';
    this.editMode = !!this.itemId?.id;

    this.loadDropdownData();
  }

  ngAfterViewInit(): void {
    // Load states/cities if editing
    if (this.model.country_id) {
      this.loadStates(this.model.country_id);
    }
    if (this.model.state_id) {
      this.loadCities(this.model.state_id);
    }
  }

  // Check if selected country is India (ID = 2)
  isIndia(): boolean {
    return this.model.country_id === 2;
  }

  onCountryChange() {
    this.model.state_id = null;
    this.model.city_id = null;
    this.state_list = [];
    this.city_list = [];
    
    if (this.model.country_id) {
      this.loadStates(this.model.country_id);
    }
  }

  onStateChange() {
    this.model.city_id = null;
    this.city_list = [];
    
    if (this.model.state_id) {
      this.loadCities(this.model.state_id);
    }
  }

  loadStates(countryId: number) {
    this.state_list = this.all_state_list.filter(
      (item: any) => item.country_id == countryId
    );
  }

  loadCities(stateId: number) {
    this.city_list = this.all_city_list.filter(
      (item: any) => item.state_id == stateId
    );
  }

  getCheckboxLabel(): string {
    if (this.title === 'Billing Address') {
      return 'Same for Shipping Address';
    } else if (this.title === 'Shipping Address') {
      return 'Same for Billing Address';
    }
    return '';
  }

  send() {
    this.ngForm.onSubmit(undefined);
  }

  saveFormsubmit(f: NgForm) {
    // Check basic validation
    if (!f.valid) {
      return;
    }

    // Check city validation - only required for India
    if (this.isIndia() && !this.model.city_id) {
      // Mark form as submitted by calling onSubmit
      f.onSubmit(undefined);
      return;
    }

    let dataModel = { ...this.model };
    let itemId = this.model.id;

    if ((!itemId || itemId == '') && this.model.same_for_other) {
      const currentAddress = { ...dataModel };
      const otherAddress = { ...dataModel };

      if (this.title === 'Billing Address') {
        currentAddress.address_type = 'billing_address';
        otherAddress.address_type = 'shipping_address';

        delete currentAddress.same_for_other;
        delete otherAddress.same_for_other;
        delete currentAddress.id;
        delete otherAddress.id;

        this.addBothAddresses.emit({
          primary: currentAddress,
          secondary: otherAddress,
          primaryType: this.title,
        });
      } else if (this.title === 'Shipping Address') {
        currentAddress.address_type = 'shipping_address';
        otherAddress.address_type = 'billing_address';

        delete currentAddress.same_for_other;
        delete otherAddress.same_for_other;
        delete currentAddress.id;
        delete otherAddress.id;

        this.addBothAddresses.emit({
          primary: currentAddress,
          secondary: otherAddress,
          primaryType: this.title,
        });
      }
    } else if (!itemId || itemId == '') {
      delete dataModel.same_for_other;
      delete dataModel.id;
      this.selectedWarehouse.emit(dataModel);
    } else {
      delete dataModel.same_for_other;
      this.selectedWarehouse.emit(dataModel);
    }

    this.activeModal.close();
  }

  loadDropdownData() {
    this.loading = true;
    this.apiService.get('common/getDropdownData').subscribe(
      (data: any) => {
        const dataList = data.data || {};
        this.country_list = dataList?.country_list || [];
        this.all_state_list = dataList?.state_list || [];
        this.all_city_list = dataList?.city_list || [];

        // Load states/cities after dropdown data is loaded
        if (this.model.country_id) {
          this.loadStates(this.model.country_id);
        }
        if (this.model.state_id) {
          this.loadCities(this.model.state_id);
        }
        this.loading = false;
      },
      (error) => {
        console.error('Error loading dropdown data:', error);
        this.loading = false;
      }
    );
  }
}