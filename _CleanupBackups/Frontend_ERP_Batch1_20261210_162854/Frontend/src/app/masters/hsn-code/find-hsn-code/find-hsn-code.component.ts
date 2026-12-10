import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { AddHsnCodeComponent } from '../add-hsn-code/add-hsn-code.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-find-hsn-code',
  standalone: true,
  imports: [CommonModule, FormsModule, SharedModule],
  templateUrl: './find-hsn-code.component.html',
  styleUrl: './find-hsn-code.component.scss'
})
export class FindHsnCodeComponent {
  options = { buttonAlign: 'left' };
  
  tableHeaders = [
    { key: 'hsn_code', display: 'HSN Code' },
    { key: 'hsn_description', display: 'Description' },
    { key: 'is_active', display: 'Status', condition: (item) => item.is_active === 1 ? 'Active' : 'Inactive' },
  ];
  
  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseHsnCode(item)
    }
  ];
  
  @Input() method: any = '';
  @Input() country_id: any;
  @Output() selectedHsnCode: EventEmitter<any> = new EventEmitter<any>();
  
  inputs: { id: any, hsn_code: string, hsn_description: string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;

  loading = false;
  title: any = "Find HSN Code";
  returnUrl: string | undefined;
  btnName = "Ok";
  hsnCodeList: any = [];
  modalRef: any;
  search: any;
  filteredHsnCodes: any[];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    public activeModal: NgbActiveModal,
    private warehouseService: WarehouseService,
  ) {
    this.filteredHsnCodes = this.inputs;
  }

  ngOnInit() {
    this.getAll();
    
    // Subscribe to HSN code list changes if needed
    this.masterService.getHsnCodeDataList().subscribe(dataList => {
      console.log("HSN Code List:", dataList);
      if (dataList && dataList.length > 0) {
        this.filteredHsnCodes = dataList;
      }
    });
  }

  getAll() {
    this.apiService.get('hsn-code')
      .subscribe(
        data => {
          this.hsnCodeList = data.data;
          this.inputs = data.data;
          this.filteredHsnCodes = this.inputs;
          console.log('HSN Code List:', this.hsnCodeList);
        },
        error => {
          console.error('Error fetching HSN codes:', error);
          this.toastr.error('Error fetching HSN codes', 'Error');
        }
      );
  }

  filterHsnCodes() {
    if (!this.search || this.search.trim() === '') {
      this.filteredHsnCodes = this.inputs;
    } else {
      const searchTerm = this.search.toLowerCase();
      this.filteredHsnCodes = this.inputs.filter(hsnCode =>
        hsnCode.hsn_code.toLowerCase().includes(searchTerm) ||
        (hsnCode.hsn_description && hsnCode.hsn_description.toLowerCase().includes(searchTerm))
      );
    }
  }

  chooseHsnCode(model: any) {
    this.selectedHsnCode.emit(model);
    console.log("Selected HSN Code:", model);
    this.activeModal.close();
  }

  openAddHsnCodeModal() {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };

    const modalRef = this.modal.open(AddHsnCodeComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    
    // Refresh the list after modal is closed
    modalRef.result.then(
      (result) => {
        this.getAll();
      },
      (reason) => {
        this.getAll();
      }
    );
  }

  closeModal() {
    this.activeModal.close();
  }

  onSearchInput() {
    this.filterHsnCodes();
  }

  clearSearch() {
    this.search = '';
    this.filterHsnCodes();
  }
}