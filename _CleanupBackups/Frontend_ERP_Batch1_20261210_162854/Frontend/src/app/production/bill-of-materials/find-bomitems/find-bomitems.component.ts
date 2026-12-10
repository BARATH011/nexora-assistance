import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
  import { ActivatedRoute, Router } from '@angular/router';
  import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
  import { ApiService } from 'src/app/_services/api.service';
  import { ModalService } from 'src/app/_services/modal.service';
  import { SharedModule } from 'src/app/theme/shared/shared.module';

  import { ToastrService } from 'ngx-toastr';

  import { MasterdataService } from 'src/app/_services/masterdata.service';
  import { WarehouseService } from 'src/app/_services/warehouse.service';
import { AddbomComponent } from '../addbom/addbom.component';

@Component({
  selector: 'app-find-bomitems',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './find-bomitems.component.html',
  styleUrl: './find-bomitems.component.scss'
})
export class FindBomitemsComponent {

      tableHeaders = [
        // {key:'id', display:'#' },
        { key: 'bom_id', display: 'BOM Id' },
        { key: 'item_no', display: 'Product Code' },
        { key: 'description', display: 'Product Name' },
        {key:'bom_type', display:'BOM Type' },
        { key: 'qty', display: 'Base Qty' },
       // {key:'product_std_cost', display:'Product Std Cost'},
       //  {key:'product_price', display:'Product Price'},
        // {key:'status', display:'Activity Tool Cost'},
        // {key:'total', display:'Total Cost'},
       // {key:'status', display:'Status'},
      ];

      buttonConfig = [
        {
          name: 'Choose',
          class: 'btn-primary',
          onclick: (item: any) => this.chooseWhse(item)
        }
      ];

      loading = false;
      title: any = "Find BOM";
      returnUrl: string | undefined;
      btnName = "Add New";

      model: any = {

      };
      @Input() item_listed: any;
      @Input() type: any = "Item_List";
      @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
      inputs: { id: any, first_name: string, last_name: string, emp_no: string }[] = [];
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

      ) {
        this.filteredWarehouses = this.inputs;
      }

      ngOnInit() {
       if (this.type == "CRM_List_only") {
          this.getByCRMListOnly(this.item_listed);
        }
        else {
          this.getAll(this.item_listed);
        }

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



      getAll(item_listed: any) {
        //alert(1)
        this.apiService.post('billmaterials/getByBomType', {bom_type:item_listed})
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
      getByCRMListOnly(item_listed: any) {
        //alert(2)
        this.apiService.post('billmaterials/getByCRMType', {bom_type:item_listed})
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
      chooseWhse(model: any) {
        // this.additemComponent.selectedWarehouse(model);
        this.selectedWarehouse.emit(model);
        console.log("model", model);
        this.activeModal.close();
      }

    //   chooseWhse(){
    //     console.log('selected_chk:',this.selectedItems);
    //     if(this.selectedItems.length == 0)
    //       {
    //         alert('Please select atleast one.');
    //         return;
    //       }
    //     // this.selectedWarehouse.emit(this.selectedItems);
    //     // this.activeModal.close();
    //     this.apiService.post('billmaterials/findItems', this.selectedItems)
    //     .subscribe(
    //       data => {
    //         //  console.log(data.message);

    //         const items = data.data;

    //         this.selectedWarehouse.emit(items);
    //         //this.activeModal.close();
    //       });
    // }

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
        this.activeModal.close();
        this.router.navigateByUrl('productions/bom/add');
        // const modalRef = this.modal.open(AddbomComponent, modalOptions);
        // modalRef.componentInstance.modalRef = modalRef;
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

    }
