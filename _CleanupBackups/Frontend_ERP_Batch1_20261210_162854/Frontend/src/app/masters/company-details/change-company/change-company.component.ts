import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { AlertService } from 'src/app/_services/alert.service';
@Component({
  selector: 'app-change-company',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './change-company.component.html',
  styleUrl: './change-company.component.scss'
})
export class ChangeCompanyComponent {

  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'company_name', display: 'Company Name' },
    //{ key: 'code', display: 'Code' },
  ];
  // buttonConfig = [
  //   {
  //     name: 'Choose',
  //     class: 'btn-primary',
  //     onclick: (item: any) => this.chooseWhse(item)
  //   }
  // ];
  @Input() country_id: any;
  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
  inputs: { id: any, first_name: string, last_name: string, emp_no: string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;


  loading = false;
  title: any = "Change Company";
  returnUrl: string | undefined;
  btnName = "Choose";
  locationList: any = [];
  modalRef: any;
  search: any;
  filteredWarehouses: any[];
  selectedItems: any = '';
  default_company_id: any;
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private alertService: AlertService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    public activeModal: NgbActiveModal,
    private warehouseService: WarehouseService,

  ) {
    this.filteredWarehouses = this.inputs;
    this.default_company_id = localStorage.getItem('default_company_id');
  }

  ngOnInit() {


    this.getAll();


  }



  getAll() {
    this.apiService.get('company')
      .subscribe(
        data => {
          this.filteredWarehouses = data.data;
          this.filteredWarehouses.forEach(item => {
            item.selected = item.id == this.default_company_id;
          });
          console.log("this.filteredWarehouses",this.filteredWarehouses)
        });
  }

  toggleCheckbox(item: any): void {

    this.filteredWarehouses.forEach(i => i.selected = false); // Uncheck all checkboxes
    item.selected = true; // Check the selected checkbox
    this.selectedItems = item.id;
  }

  // Get selected items
  getSelectedItems(): any[] {
    // return this.tableData.filter(item => item.selected);
    return this.filteredWarehouses.filter(item => item.selected).map(item => item.id);
  }


  chooseWhse() {
    //this.selectedItems = this.getSelectedItems()
    console.log('selected_chk:', this.selectedItems);
    if (this.selectedItems == '') {
      this.alertService.showAlert('Warning', 'Please select Company.', 'warning');
      return;
    }

    // const selectedFilteredItems = this.filteredWarehouses.filter((item: any) => 
    //   this.selectedItems.includes(item.id)
    // );
    this.updateUserCompany(this.selectedItems);
    // Logging the filtered items based on selected ids
    console.log('Filtered items:', this.selectedItems);
    //this.selectedWOItems = selectedFilteredItems;
    // this.selectedWarehouse.emit(this.selectedItems);
    // this.activeModal.close();

  }



  closeModal() {
    this.activeModal.close();

  }

  updateUserCompany(company_id) {

    this.alertService.showConfirm('Are you sure?', 'You want to add this query. Continue?')
      .then((result) => {
        if (result.isConfirmed) {
          this.apiService.post('users/updateUserCompany', { company_id })
            .subscribe(
              data => {

                if (data.status == "success") {
                  this.toastr.success(data.message, 'Success');

                  // this.getAll();
                  //this.masterService.setDataList(data.data);
                  localStorage.setItem('default_company_id', data.company_id);
                  this.activeModal.close();
                }
                else {
                  this.toastr.success(data.message, 'Error');
                }
              });
        } else if (result.isDismissed) {
          // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
        }
      });


  }

}
