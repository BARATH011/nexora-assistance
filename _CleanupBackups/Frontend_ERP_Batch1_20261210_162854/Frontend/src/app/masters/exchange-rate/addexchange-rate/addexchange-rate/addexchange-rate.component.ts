import { ChangeDetectorRef, Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { UsersService } from 'src/app/_services/users.service';

@Component({
  selector: 'app-addexchange-rate',
  // standalone: true,
  // imports: [],
  templateUrl: './addexchange-rate.component.html',
  styleUrl: './addexchange-rate.component.scss'
})

export class AddexchangeRateComponent {

  tableHeaders = [
    //{key:'id', display:'#' },
    { key: 'item_no', display: 'Item No' },
    { key: 'name', display: 'Currency Name' },

  ];
  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseWhse1(item)
    }
  ];

  title: any = "Add Exchange Rate";
  model: any = {
    id: '',
    name: '',
    is_active: 1
  };
  btnName = "Save";
  loading = false;
  returnUrl: string | undefined;
  @Input() branchList: any[];
  @Input() itemId: any = {
    id: '',
    name: '',
    is_active: 1
  };

  branchComonent: any;
  @ViewChild('f') ngForm: NgForm;
  @Input() method: any = "Single";
  filteredWarehouses: any[];
  selectedItemIds: number[] = [];
  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
  selectedItems: number[] = [];
  @Input() currency_listed: any;
  editMode: boolean = false;
  local_currency: any = {};
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,

    private toastr: ToastrService,
    private masterService: MasterdataService,
    private cdr: ChangeDetectorRef,

    public activeModal: NgbActiveModal,
    private usersService: UsersService
  ) {
    this.local_currency = this.usersService.getLocalCurrency();
  }

  ngOnInit() {
    console.log("branchId:", this.itemId);
    this.model.local_currency = this.local_currency;
    const today = new Date().toISOString().split('T')[0]; // format YYYY-MM-DD

    // Always start with defaults
    this.model = {
      fromDate: today,
      toDate: today,
      local_currency_id: this.local_currency.id,
      local_currency_name: this.local_currency.name,
      ...this.itemId,  // merge itemId values if they exist

    };

    if (this.itemId?.id == "") {
      this.title = "Add Exchange Rate";
      this.btnName = "Save";
    } else {
      this.title = "Edit Exchange Rate";
      this.btnName = "Update";
      this.editMode = true;

      // pick the correct date
      const rowDate = this.itemId.created_at || this.itemId.month;
      console.log("itemId received in modal:", this.itemId);
      console.log("Using rowDate:", rowDate);

      // ✅ delay so Angular won’t throw ExpressionChanged error
      setTimeout(() => {
        this.model.fromDate = rowDate;
        console.log("Calling getItemData with:", this.model.fromDate);

        this.getItemData(this.model.fromDate);
      });
    }

    this.getAll(this.currency_listed);
  }


  getAll(currency_listed: any) {
    this.apiService.get('currency').subscribe(data => {
      this.filteredWarehouses = data.data.map((currency: any) => ({
        ...currency,
        checked: false,
        rate: ''
      }));
      this.cdr.detectChanges();
    });
  }

  getItemData(rowDate: string) {
    console.log("getItemData called with raw date:", rowDate);
    if (!rowDate) return;

    // normalize to YYYY-MM-DD
    const dateObj = new Date(rowDate);
    if (isNaN(dateObj.getTime())) {
      console.error("Invalid date:", rowDate);
      return;
    }
    const fromDate = dateObj.toISOString().split('T')[0];
    console.log("Fetching exchange rate for:", fromDate);

    this.filteredWarehouses = [];

    this.apiService.get('exchangerate/date/' + fromDate).subscribe({
      next: (data) => {
        if (data.status === "success") {
          this.filteredWarehouses = data.data.map((currency: any) => ({
            id: currency.currency_id,
            code: currency.code,
            name: currency.name,
            checked: currency.exchange_rate !== null,
            rate: currency.exchange_rate ?? '',
            created_at: currency.created_at ? currency.created_at.split('T')[0] : ''
          }));

          // ✅ update model after data loads
          this.model.fromDate = fromDate;
          console.log("Data mapped:", this.filteredWarehouses);

          // mark for update
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        console.error("Error fetching data", err);
      }
    });
  }


onCurrencyChecked(item: any) {
  // ✅ If this currency is the local currency, set exchange rate to 1 and make readonly
  if (item.code === this.model.local_currency_name || item.id === this.model.local_currency_id) {
    item.rate = '1';
  }
  // If unchecked, clear rate
  if (!item.checked) {
    item.rate = '';
  }
}

  /** Utility to prevent invalid characters (allow numbers and . only) */
  validateRateInput(event: KeyboardEvent) {
    const allowedRegex = /^[0-9.]$/;
    if (!allowedRegex.test(event.key)) {
      event.preventDefault();
    }
  }
  send() { this.ngForm.onSubmit(undefined); }
saveBranchFormsubmit(f: NgForm) {
  // collect selected currencies
  const selectedCurrencies = this.filteredWarehouses
    .filter(item => item.checked)
    .map(item => ({
      currency_id: item.id,
      exchange_rate: item.rate
    }));

  // 1️⃣ Validation: no empty exchange_rate for checked items
  const invalid = selectedCurrencies.some(item => item.exchange_rate === '' || item.exchange_rate === null || item.exchange_rate === undefined);
  if (invalid) {
    this.toastr.error('Please enter exchange rate for all selected currencies.', 'Validation Error');
    return;
  }

  // 2️⃣ Build model
  const dataModel = {
    ...this.model,
    currencies: selectedCurrencies
  };

  console.log("Final dataModel to send:", dataModel);

  if (!this.model.id) {
    this.saveItem(dataModel);
  } else {
    this.updateItem(dataModel);
  }
}

  saveItem(model: any) {

    this.apiService.post('exchangerate/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setExchangerateDataList(data.data);
            //this.modalService.close();
            this.activeModal.close(true);
          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    alert(itemId)
    this.apiService.post('exchangerate/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setCurrencyDataList(data.data);
            //this.modalService.close();
            this.activeModal.close();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }

  chooseWhse1(model: any) {
    //alert(1);
    // this.additemComponent.selectedWarehouse(model);
    this.selectedWarehouse.emit(model);
    console.log("model", model);
    this.activeModal.close();
  }
  handleSelectedItems(selectedItems: number[]): void {
    console.log('Selected Items received from app-data-table:', selectedItems); // Debugging
    this.selectedItems = selectedItems; // Update parent `selectedItems`
  }

  get emptyRows() {
    const minRows = 7;
    const itemsLength = this.model?.machines?.length || 0;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }

}
