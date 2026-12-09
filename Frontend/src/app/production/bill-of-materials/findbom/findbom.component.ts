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
  selector: 'app-findbom',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './findbom.component.html',
  styleUrl: './findbom.component.scss'
})
export class FindbomComponent {



      tableHeaders = [
        // {key:'id', display:'#' },
        { key: 'bom_id', display: 'Base Line' },
        { key: 'item_no', display: 'Item Code' },
        { key: 'description', display: 'Item Name' },
        {key:'uom_group_id', display:'UOM' },
        { key: 'quantity', display: 'Base Qty' },
        {key:'product_std_cost', display:'Last Pur.Price'},
        {key:'remarks', display:'Remarks'},
        {key:'status', display:'Activity Tool Cost'},
        {key:'total', display:'Total Cost'},
       // {key:'status', display:'Status'},
      ];



      loading = false;
      title: any = "Find BOM";
      returnUrl: string | undefined;
      btnName = "Choose";
      @Input() type: any = "Item_List";
      model: any = {

      };
      @Input() item_listed: any;
      @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
      inputs: { id: any, first_name: string, last_name: string, emp_no: string }[] = [];
      @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
      @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;
      @Output() refreshBom = new EventEmitter<void>(); // Output event to notify parent about refresh
      @Input() method: any = "multipleSelect";
      @Input() process_id: any;
      @Input() preselectedBOMs: any[] = [];
      @Input() unselectedBOMs: any[] = [];

      buttonConfig = [
        {
          name: 'Choose',
          class: 'btn-primary',
          onclick: (item: any) => this.chooseWhse1(item)
        }
      ];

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

        this.filteredWarehouses = [];
        if (this.method == "Single") {
          this.btnName = "New"
        }
        else if (this.method == "multipleSelect") {
          this.btnName = "Choose"
        }

         if (this.type == "BOM_List_only") {
          this.getByBOMListOnly(this.item_listed)
        }
        else {
          this.getAll(this.item_listed);
        }
       // this.getAll(this.item_listed);
        this.masterService.getDataList().subscribe(dataList => {
          this.filteredWarehouses = dataList;
        });
      }

      refreshBomDetails() {
        // Emit event to notify parent component that BOM details should be cleared
        this.refreshBom.emit();
        console.log('BOM Details have been cleared.');
        this.activeModal.close();
      }


  chooseWhse1(model: any) {
    //alert(1);
    // this.additemComponent.selectedWarehouse(model);
    this.selectedWarehouse.emit(model);
    console.log("model", model);
    this.activeModal.close();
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
    onSubmitForm() {
      console.log("method", this.method);
      
    if (this.method == "Single") {
      this.openAddWhseModal();
    }
    else if (this.method == "multipleSelect") {
      this.chooseWhse();
    }
  }

      getAll(item_listed: any) {
        this.apiService.get('billmaterials/findAll')
          .subscribe(
            data => {
              //  console.log(data.message);
              this.locationList = data.data;
              this.inputs = data.data;
              //  this.inputs.push({ id: '', warehouse_name: '', warehouse_code:'' });
              this.filteredWarehouses = this.inputs;
              console.log('this.locationList:' + JSON.stringify(this.locationList));
              this.cdr.detectChanges();
            });
      }

      getByBOMListOnly(item_listed: any) {
        this.apiService.get('billmaterials/get_Bom_List/' + item_listed).subscribe(data => {
          let allBOMs = data.data;

          const preselected = this.preselectedBOMs || [];
          const unselected = this.unselectedBOMs || [];

          const preselectedIds = preselected.map(b => b.base_line_id);
          const usedBaseLineIds = unselected.map(b => b.base_line_id);

          let filteredBOMs: any[] = [];
     // alert(preselected.length)
          if (preselected.length === 0 && usedBaseLineIds.length === 0) {
            // Case 1: First process_id – show nothing (or show all BOMs if needed)
            filteredBOMs = allBOMs;
          } else if(this.preselectedBOMs.length > 0){
            filteredBOMs = allBOMs.filter(bom => preselectedIds.includes(bom.base_line_id));

          }else {
            // Case 2: Later process_ids – exclude BOMs already used elsewhere
            filteredBOMs = allBOMs.filter(bom =>
              !usedBaseLineIds.includes(bom.base_line_id) || preselectedIds.includes(bom.base_line_id)


            );
          }

          this.filteredWarehouses = filteredBOMs;
          console.log('Filtered Warehouses (merged logic):', this.filteredWarehouses);
          this.cdr.detectChanges();
        });
      }


      chooseWhse() {
        console.log('selected_chk:', [...this.selectedItems]);

        if (this.selectedItems.length === 0) {
          alert('Please select at least one.');
          return;
        }

        this.selectedWarehouse.emit([...this.selectedItems]); // Emit the array of selected items
        console.log('Emitted Selected Items:', [...this.selectedItems]);

        this.activeModal.close();
      }
      chooseWhse2(){
        console.log('selected_chk:',this.selectedItems);
        if(this.selectedItems.length == 0)
          {
            alert('Please select atleast one.');
            return;
          }
        // this.selectedWarehouse.emit(this.selectedItems);
        // this.activeModal.close();
        this.apiService.post('billmaterials/findItems', this.selectedItems)
        .subscribe(
          data => {
            //  console.log(data.message);

            const items = data.data;

            this.selectedWarehouse.emit(items);
            //this.activeModal.close();
          });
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

    }
