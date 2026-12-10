// import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
// import { ActivatedRoute, Router } from '@angular/router';
// import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
// import { ApiService } from 'src/app/_services/api.service';
// import { ModalService } from 'src/app/_services/modal.service';
// import { SharedModule } from 'src/app/theme/shared/shared.module';

// import { ToastrService } from 'ngx-toastr';
 
// import { MasterdataService } from 'src/app/_services/masterdata.service';
// import { WarehouseService } from 'src/app/_services/warehouse.service';
// import { AdditemComponent } from '../../items/additem/additem.component';


// @Component({
//   selector: 'app-findca',
//  // standalone:true,
//   //imports:[SharedModule],
//   templateUrl: './findca.component.html',
//   styleUrl: './findca.component.scss'
// })
// export class FindcaComponent {
 
//   tableHeaders = [ 
//     // {key:'id', display:'#' },
//     {key:'account_no', display:'Account No'},
//     {key:'account_name', display:'Account Name' },
//     {key:'account_balance', display:'Account Balance' },
    
//   ];

//   buttonConfig = [
//     {
//       name: 'Choose',
//       class: 'btn-primary',
//       onclick: (item: any) => this.chooseWhse(item)
//     }
//   ];

//   loading = false;
//   title : any = "Find Accounts";
//   returnUrl: string | undefined;
//   btnName = "New";
  
//   model: any = { 
    
//   };
//         @Input() item_listed:any;
//         @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
//         inputs: { id:any,  first_name: string , last_name:string, emp_no:string}[] = [];
//         @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
//         @ViewChildren('inputCodeField') inputCodeFields!:QueryList<ElementRef>;
        
//         locationList: any = [];
//         modalRef: any;
//         search:any;
//         filteredWarehouses: any[];
//         constructor(
//           private route: ActivatedRoute,
//           private router: Router,
//           private modal: NgbModal,
//           private modalService : ModalService,
//           private apiService : ApiService,
//           private cdr: ChangeDetectorRef,
//           private zone: NgZone,
//           private toastr: ToastrService,
//           private masterService: MasterdataService,
//           public activeModal: NgbActiveModal,
//           private warehouseService: WarehouseService,
//           private additemComponent : AdditemComponent
//            ) { 
//             this.filteredWarehouses = this.inputs;
//            }
          
//         ngOnInit() {
//           this.getAll(this.item_listed);
//           this.masterService.getDataList().subscribe(dataList => {
//             this.filteredWarehouses = dataList;
//           });
//         }
        
//         filterWarehouses() {
//           this.filteredWarehouses = this.inputs.filter(warehouse =>
//             warehouse.first_name.toLowerCase().includes(this.search.toLowerCase())  ||
//             warehouse.last_name.toLowerCase().includes(this.search.toLowerCase()) ||
//             warehouse.emp_no.toLowerCase().includes(this.search.toLowerCase())
//           );
//         }
      
//         getAll(item_listed:any)
//         {
//            this.apiService.get('caccount/getAllActive')
//                   .subscribe(
//                       data => {
//                         //  console.log(data.message);
//                         this.locationList = data.data;
//                          this.inputs = data.data;
//                        //  this.inputs.push({ id: '', warehouse_name: '', warehouse_code:'' });
//                        this.filteredWarehouses = this.inputs;
//                          console.log('this.locationList:'+JSON.stringify(this.locationList));
//                       });
//         }
        
//         chooseWhse(model:any){
//          // this.additemComponent.selectedWarehouse(model);
//          this.selectedWarehouse.emit(model);
//           console.log("model",model);
//           this.activeModal.close();
//         }
      
         
      
//         openAddWhseModal(){
//           const modalOptions: NgbModalOptions = {
//             backdrop: 'static',
//             keyboard: false,
//             size:'xl'
//           };
        
//           const modalRef = this.modal.open(AdditemComponent, modalOptions);
//           modalRef.componentInstance.modalRef = modalRef;
//          // const modalRef =  this.modalService.showStaticModal('lg','Add Item', AddwarehouseComponent);
//           // modalRef.componentInstance.filteredWarehouses.subscribe((warehouse: any) => {
//           //   this.getAll();
//           // });
//         }
        
//          closeModal() {
//           this.activeModal.close();
//           // Remove objects with empty id and name properties
//           //this.locationList = this.locationList.filter((location: { id: any; name: string; }) => location.id !== "" && location.name !== "");
      
//           //console.log(' this.locationLit----:',  this.locationList)
//          // this.warehouseService.setStateList(this.locationList);
//         }
      
//       }
      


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
import { AddcaComponent } from '../addca/addca.component';
@Component({
  selector: 'app-findca',
  templateUrl: './findca.component.html',
  styleUrl: './findca.component.scss'
})
export class FindcaComponent {
  loading = false;
  title: any = "Find Accounts";
  returnUrl: string | undefined;
  btnName = "New";

  tableHeaders = [ 
    { key: 'account_no', display: 'Account No' },
    { key: 'account_name', display: 'Account Name' },
    { key: 'account_balance', display: 'Account Balance' },
  ];

  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseAccount(item) // Renamed this one
    }
  ];
  
  @Input() accountType: string = '';
  @Input() item_listed: any;
  @Input() method: any = "Single";
  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
  inputs: { id: any, account_no: string, account_name: string, account_balance: string }[] = [];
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
    private additemComponent: AdditemComponent
  ) {
    this.filteredWarehouses = this.inputs;
  }

  ngOnInit() {
    if (this.method == "Single") {
      this.btnName = "Ok";
    }
    else if (this.method == "multipleSelect") {
      this.btnName = "Choose";
    }

    this.getAll(this.item_listed);
    this.masterService.getDataList().subscribe(dataList => {
      this.filteredWarehouses = dataList;
    });
  }

  onSubmitForm() {
    if (this.method == "Single") {
      // this.openAddWhseModal();
       this.closeModal();
    }
    else if (this.method == "multipleSelect") {
      this.chooseMultipleAccounts(); // Renamed this one
    }
  }

  filterWarehouses() {
    this.filteredWarehouses = this.inputs.filter(warehouse =>
      warehouse.account_no.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.account_name.toLowerCase().includes(this.search.toLowerCase()) ||
      (warehouse.account_balance && warehouse.account_balance.toString().toLowerCase().includes(this.search.toLowerCase()))
    );
  }

  // getAll(item_listed: any) {
  //   this.apiService.get('caccount/getAllActive')
  //     .subscribe(
  //       data => {
  //         this.locationList = data.data;
  //         this.inputs = data.data;
  //         this.filteredWarehouses = this.inputs;
  //         console.log('this.locationList:' + JSON.stringify(this.locationList));
  //       });
  // }

   getAll(item_listed: any) {
    let url = 'caccount/getAllActive';
    
    // Add account_type as query parameter if provided
    if (this.accountType) {
      url += `?account_type=${this.accountType}`;
    }
    
    this.apiService.get(url)
      .subscribe(
        data => {
          this.locationList = data.data;
          this.inputs = data.data;
          this.filteredWarehouses = this.inputs;
          console.log('Filtered accounts by type:', this.accountType, this.locationList);
        });
  }


  // Single selection method
  chooseAccount(model: any) {
    this.selectedWarehouse.emit(model);
    console.log("model", model);
    this.activeModal.close();
  }

  handleSelectedItems(selectedItems: any[]): void {
    this.selectedItems = selectedItems;
  }

  // Multiple selection method
  chooseMultipleAccounts() {
    if (this.selectedItems.length == 0) {
      alert('Please select at least one.');
      return;
    }

    this.selectedWarehouse.emit(this.selectedItems);
    this.activeModal.close();
  }

  openAddWhseModal() {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'xl'
    };

    const modalRef = this.modal.open(AdditemComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  }
  
  openAddNew() {
  this.modalRef = this.modalService.showStaticModal('lg', 'Add Item', AddcaComponent);

  // Refresh the account list once the Add Item modal closes,
  // so the newly created account shows up immediately without
  // touching any existing search/filter/choose logic.
  if (this.modalRef?.result) {
    this.modalRef.result
      .then(() => this.getAll(this.item_listed))
      .catch(() => this.getAll(this.item_listed));
  }
}

  closeModal() {
    this.activeModal.close();
  }
}