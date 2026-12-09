import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
 
@Component({
  selector: 'app-wo-item-selection',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './wo-item-selection.component.html',
  styleUrl: './wo-item-selection.component.scss'
})
export class WoItemSelectionComponent {
  
      tableHeaders = [
        // {key:'id', display:'#' },
        { key: 'wo_no', display: 'WO No' },
        { key: 'item_no', display: 'Item Code' },
        { key: 'item_name', display: 'Item Name' },
        {key:'yarn_fabric_color', display:'Color' },
        { key: 'size', display: 'Size' },
        {key:'combo', display:'Combo'},
        {key:'tag_no', display:'TagNo'},
        {key:'project_code', display:'PrjCode'},
        {key:'part_no', display:'PartNo'},
        {key:'part_description', display:'PartDesc'}
       // {key:'status', display:'Status'},
      ];
    
      
    
      loading = false;
      title: any = "Item Selection";
      returnUrl: string | undefined;
      btnName = "Ok";
    
      model: any = {
    
      };
      @Input() item_listed: any;
      @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
      inputs: { id: any, first_name: string, last_name: string, emp_no: string }[] = [];
      @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
      @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;
    
       
      selectedItems: number[] = [];
      locationList: any = [];
      modalRef: any;
      search: any;
      filteredWarehouses: any[];
  selectedWOItems: any;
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
        this.filteredWarehouses = this.inputs;
      }
    
      ngOnInit() {
    
        this.getAll();
        this.masterService.getDataList().subscribe(dataList => {
          this.filteredWarehouses = dataList;
        });
      } 
    
      handleSelectedItems(selectedItems: any[]): void {
        console.log('Selected Items in Parent Component:', selectedItems);
        // Handle selected items as needed
        this.selectedItems = selectedItems;
       
      }
  
      filterWarehouses() {
        this.filteredWarehouses = this.inputs.filter(warehouse =>
          warehouse.first_name.toLowerCase().includes(this.search.toLowerCase())  ||
          warehouse.last_name.toLowerCase().includes(this.search.toLowerCase()) ||
          warehouse.emp_no.toLowerCase().includes(this.search.toLowerCase())
        );
      }
    
    
      getAll() {
        this.apiService.get('workorder/findAll')
          .subscribe(
            data => {
              //  console.log(data.message);
              this.locationList = data.data;
              this.inputs = data.data;
              //  this.inputs.push({ id: '', warehouse_name: '', warehouse_code:'' });
              this.filteredWarehouses = this.inputs;
              console.log('this.locationList:' + JSON.stringify(this.locationList));
            });
      }
    
      chooseWhse(){
        console.log('selected_chk:',this.selectedWOItems);
        if(this.selectedWOItems.length == 0)
          {
            alert('Please select atleast one.');
            return;
          }
         this.selectedWarehouse.emit(this.selectedWOItems);
        // this.activeModal.close();
        // this.apiService.post('workorder/findItems', this.selectedItems)
        // .subscribe(
        //   data => {
        //     //  console.log(data.message);
  
        //     const items = data.data;
           
        //     this.selectedWarehouse.emit(items);
        //     //this.activeModal.close();
        //   });
    }
    
    onCheckboxChange(event: any, itemId: number): void {
      if (event.target.checked) {
        this.selectedItems.push(itemId);
      } else {
        const index = this.selectedItems.indexOf(itemId);
        if (index > -1) {
          this.selectedItems.splice(index, 1);
        }
      }
      console.log('Selected Items:', this.selectedItems);
    }
    
    
      openAddWhseModal() {
        const modalOptions: NgbModalOptions = {
          backdrop: 'static',
          keyboard: false,
          size: 'xl'
        };
    
        const modalRef = this.modal.open('AddmachineComponent', modalOptions);
        modalRef.componentInstance.modalRef = modalRef;
        // const modalRef =  this.modalService.showStaticModal('lg','Add Item', AddwarehouseComponent);
        // modalRef.componentInstance.filteredWarehouses.subscribe((warehouse: any) => {
        //   this.getAll();
        // });
      }
    
      closeModal() {
        this.activeModal.close();
        // Remove objects with empty id and name properties
        //this.locationList = this.locationList.filter((location: { id: any; name: string; }) => location.id !== "" && location.name !== "");
    
        //console.log(' this.locationLit----:',  this.locationList)
        // this.warehouseService.setStateList(this.locationList);
      }
    
      moveSelectedItems() {
        console.log('selected_chk:', this.selectedItems);
        
        if (this.selectedItems.length == 0) {
          alert('Please select at least one.');
          return;
        }
      
        // Use .filter() correctly and update selected items
        const selectedFilteredItems = this.filteredWarehouses.filter((item: any) => 
          this.selectedItems.includes(item.id)
        );
      
        // Logging the filtered items based on selected ids
        console.log('Filtered items:', selectedFilteredItems);
        this.selectedWOItems = selectedFilteredItems;
        // Emit or do further processing with selectedFilteredItems as needed
        // this.selectedWarehouse.emit(selectedFilteredItems);
      }
      
    }
    