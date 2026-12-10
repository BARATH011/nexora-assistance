import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { AdditemComponent } from '../../items/additem/additem.component';
import { AddpartnerComponent } from '../addpartner/addpartner.component';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-findpartner',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './findpartner.component.html',
  styleUrl: './findpartner.component.scss'
})
export class FindpartnerComponent {
  loading = false;
  title: any = "Find Business Partner";
  returnUrl: string | undefined;
  btnName = "New";

  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'name', display: 'Name' },
    { key: 'code', display: 'Code' },
    { key: 'mobile', display: 'Mobile' },
    //{key:'description', display:'Description' },

    //{key:'status', display:'Status'},
  ];

  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseWhse1(item)
    }
  ];

  @Input() partner_type: any;
  @Input() method: any = "Single";
    @Input() page_type: string = '';
   @Input() menuId: any;
   @Output() partnerAdded: EventEmitter<any> = new EventEmitter<any>();
  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
  inputs: { id: any, name: string, code: string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;

  selectedItems: number[] = [];
  locationList: any = [];
  modalRef: any;
  search: any;
  filteredWarehouses: any[];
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
    private additemComponent: AdditemComponent,
     private tabService: TabService 
  ) {
    this.filteredWarehouses = this.inputs;
  }

  ngOnInit() {

    if (this.method == "Single") {
      this.btnName = "Ok"
    }
    else if (this.method == "multipleSelect") {
      this.btnName = "Choose"
    }

    this.getAll(this.partner_type);
    // this.masterService.getDataList().subscribe(dataList => {
    //   this.filteredWarehouses = dataList;
    // });

  }

  onSubmitForm() {
    if (this.method == "Single") {
      this.closeModal();
    }
    else if (this.method == "multipleSelect") {
      this.chooseWhse();
    }
  }

  // filterWarehouses() {
  //   this.filteredWarehouses = this.inputs.filter(warehouse =>
  //     warehouse.name.toLowerCase().includes(this.search.toLowerCase()) ||
  //     warehouse.code.toLowerCase().includes(this.search.toLowerCase())
  //   );
  // }
  filterWarehouses() {
  const searchTerm = this.search.toLowerCase().replace(/\s+/g, '');
  
  this.filteredWarehouses = this.inputs.filter(warehouse =>
    warehouse.name.toLowerCase().replace(/\s+/g, '').includes(searchTerm) ||
    warehouse.code.toLowerCase().replace(/\s+/g, '').includes(searchTerm)
  );
}

  getAll(partner_type: any) {
    // Lightweight endpoint: same full list, but without the heavy contact/address JSON
    // that was making this payload 20MB+ and timing out.
    const slim = this.method == 'Single' ? '&slim=1' : '';
    this.apiService.get(`businesspartner/searchByPartnertypePaged/${partner_type}?search=&page=1&page_size=100000${slim}`)
      .subscribe(
        data => {

          this.locationList = data.data;
          this.inputs = data.data;
          //  this.inputs.push({ id: '', warehouse_name: '', warehouse_code:'' });
          this.filteredWarehouses = this.inputs;

        });
  }

  // chooseWhse1(model: any) {
  //   // this.additemComponent.selectedWarehouse(model);
  //   this.selectedWarehouse.emit(model);
  
  //   this.activeModal.close();
  // }
  chooseWhse1(model: any) {
    this.loading = true;
    this.apiService.get('businesspartner/' + model.id).subscribe(
      data => {
        this.loading = false;
        if (data.status === 'success') {
          this.selectedWarehouse.emit(data.data);
        } else {
          this.selectedWarehouse.emit(model);
        }
        this.activeModal.close();
      },
      error => {
        this.loading = false;
        console.error('Error loading full BP details on choose:', error);
        this.selectedWarehouse.emit(model);
        this.activeModal.close();
      }
    );
  }

  handleSelectedItems(selectedItems: any[]): void {
   
    // Handle selected items as needed
    this.selectedItems = selectedItems;

  }

   get hideAddButton(): boolean {
    return this.page_type === 'Sales Quotation';
  }

  chooseWhse() {
    
    if (this.selectedItems.length == 0) {
      alert('Please select atleast one.');
      return;
    }

    // const selectedFilteredItems = this.filteredWarehouses.filter((item: any) =>
    //   this.selectedItems.includes(item.id)
    // );

    // Logging the filtered items based on selected ids
  // console.log('Filtered items:', this.selectedItems);
    //this.selectedWOItems = selectedFilteredItems;
    this.selectedWarehouse.emit(this.selectedItems);
    this.activeModal.close();
     
  }

  openAddWhseModal() {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };

    const modalRef = this.modal.open(AddpartnerComponent, modalOptions);
    modalRef.componentInstance.modelType = 'Model';
    modalRef.componentInstance.modalRef = modalRef;
    //this.router.navigateByUrl('masters/businesspartner/add');
    // const modalRef =  this.modalService.showStaticModal('lg','Add Item', AddwarehouseComponent);
    // modalRef.componentInstance.filteredWarehouses.subscribe((warehouse: any) => {
    //   this.getAll();
    // });
    //this.activeModal.close();
  }

  //  openAddBusinessPartner() {
    
  //   this.activeModal.close();
  
  //   this.tabService.changeMenuType(
  //     "Add Business Partner", 
  //     AddpartnerComponent, 
  //     'masters/businesspartner/add', 
  //     0, 
  //     this.menuId
  //   );
    
    
  //   this.partnerAdded.emit({ action: 'add-partner' });
  // }

//   openAddBusinessPartner() {
 
//   const modalOptions: NgbModalOptions = {
//     backdrop: 'static',
//     keyboard: false,
//     size: 'xl' 
//   };

//   const modalRef = this.modal.open(AddpartnerComponent, modalOptions);
//   modalRef.componentInstance.modalRef = modalRef;
//   modalRef.componentInstance.modelType = 'Model';
  
  
//   modalRef.componentInstance.partner_type = this.partner_type;
//   modalRef.componentInstance.menuId = 18;

//   modalRef.result.then(
//     (result) => {
//       if (result === 'success' || result === 'saved') {
       
//         this.getAll(this.partner_type);
//         this.toastr.success('Business Partner added successfully');
//       }
//     },
//     (reason) => {

//       console.log('Modal dismissed');
//     }
//   );
// }


openAddBusinessPartner() {
  const modalOptions: NgbModalOptions = {
    backdrop: 'static',
    keyboard: false,
    size: 'xl' 
  };

  const modalRef = this.modal.open(AddpartnerComponent, modalOptions);
  modalRef.componentInstance.modalRef = modalRef;
  modalRef.componentInstance.modelType = 'Model';
  
  modalRef.componentInstance.partner_type = this.partner_type;
  modalRef.componentInstance.menuId = 18;

  modalRef.result.then(
    (result) => {
    //   if (result && result.id) {
    //     this.toastr.success('Business Partner added successfully');

    //     if (this.method === 'multipleSelect') {
    //       this.getAll(this.partner_type);
    //     } else {
    //       this.chooseWhse1(result);
    //     }
    //   }
    this.apiService.get('businesspartner/getByPartnertype/' + this.partner_type)
        .subscribe(data => {
          this.locationList = data.data;
          this.inputs = data.data;
          this.filteredWarehouses = this.inputs;
          this.search = '';
        });
    },
    
    (reason) => {
      console.log('Modal dismissed');
    }
  );
}
  closeModal() {
    this.activeModal.close();
    // Remove objects with empty id and name properties
    //this.locationList = this.locationList.filter((location: { id: any; name: string; }) => location.id !== "" && location.name !== "");

    //console.log(' this.locationLit----:',  this.locationList)
    // this.warehouseService.setStateList(this.locationList);
  }

}
