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
import { AddopertaionComponent } from '../addopertaion/addopertaion.component';


@Component({
  selector: 'app-find-opertaion-machine',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './find-opertaion-machine.component.html',
  styleUrl: './find-opertaion-machine.component.scss'
})
export class FindOpertaionMachineComponent {

  options = { buttonAlign: 'left' };

  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'process_id', display: 'Usage' },
    { key: 'machine_no', display: 'Machine/Tool No' },
    { key: 'description', display: 'Machine/Tool Name' },
    // { key: 'qty', display: 'Minimum Qty.' },
    // { key: 'setup_time', display: 'Setup Time For Min Qty' },
    // { key: 'setup_time', display: 'Setup Time Measr.' },
    // { key: 'setup_time', display: '	Setup Time' },
    // { key: 'setup_time', display: 'Setup Time Measr.' },
    // { key: 'setup_time', display: 'Alt Setup Time' },
    // { key: 'setup_time', display: 'Setup Time Measr.' },
    // { key: 'setup_time', display: 'Setup Time 2' },
    // { key: 'setup_time', display: 'Setup Time Measr.' },
    // { key: 'setup_time', display: 'Setup Time 3' },
    // { key: 'setup_time', display: 'Setup Time Measr.' },
    // { key: 'setup_time', display: 'Cycle Time' },
    // { key: 'setup_time', display: 'Cycle Time Measr.' },
    // { key: 'setup_time', display: 'Handling Time' },
    // { key: 'setup_time', display: 'Handling Time Measr.' },
    // { key: 'setup_time', display: 'Qty Per Hr.' },
    // { key: 'mc_hr_rate', display: 'M/c Hr Rate' },
    // { key: 'activity_cost', display: 'Activity Cost' },
    // { key: 'labour_qty', display: 'Labour Min./Qty' },
    // { key: 'labour_type', display: 'Labour Type' },
    // { key: 'labour_rate_per_hour', display: 'Labour Hr.Rate' },
    // { key: 'activity_labour_cost', display: 'Activity Labour Cost' },
    // { key: 'consumable_cost', display: 'Consumable Cost' },
    // { key: 'total', display: 'Total' },

    // {key:'status', display:'Status'},
  ];



  loading = false;
  //title: any = "Find Machine";
  returnUrl: string | undefined;
  btnName = "Choose";

  model: any = {

  };
  @Input() title: any;
  @Input() process_id: any;
  @Input() type: any;
  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
  inputs: { id: any, first_name: string, last_name: string, emp_no: string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;
  @Output() refreshBom = new EventEmitter<void>(); // Output event to notify parent about refresh

  @Input() method: any = "multipleSelect";
  selectedItems: number[] = [];
  locationList: any = [];
  modalRef: any;
  search: any;
  filteredWarehouses: any[];
  @Input() preselectedMachines: any[] = [];
  @Input() unselectedMachines: any[] = [];

  @Input() preselectedTOOLs: any[] = [];
  @Input() unselectedTOOLs: any[] = [];

  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseWhse1(item)
    }
  ];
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
    this.filteredWarehouses = [];
    if (this.title === "Find Machine") {
      this.method = "Single";
      this.btnName = "New";
    } else if (this.title === "Find Tools") {
      this.method = "multipleSelect";
      this.btnName = "Choose";
    }
    if (this.type == "Tools") {
      this.getToolList_Only(this.process_id, this.type);

    } else if (this.type == "Machine") {
      this.getMachineList_Only(this.process_id, this.type);
    }
    else if (this.type == "OperationLink_Machine") {
      this.getOperationLink_Machine(this.process_id, this.type);
    }
    else {
      this.getAll(this.process_id, this.type);
    }

    this.masterService.getDataList().subscribe(dataList => {
      this.filteredWarehouses = dataList;
    });
  }
  ngAfterViewInit() {
    setTimeout(() => {
      if (this.type === "Tools") {
        this.getToolList_Only(this.process_id, this.type);
      } else if (this.type == "Machine") {
        this.getMachineList_Only(this.process_id, this.type);
      }
      else if (this.type == "OperationLink_Machine") {
        this.getOperationLink_Machine(this.process_id, this.type);
      } else {
        this.getAll(this.process_id, this.type);
      }
    });
  }

  handleSelectedItems(selectedItems: any[]): void {
    console.log('Selected Items in Parent Component:', selectedItems);
    // Handle selected items as needed
    this.selectedItems = selectedItems;

  }

  filterWarehouses() {
    this.filteredWarehouses = this.inputs.filter(warehouse =>
      warehouse.first_name.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.last_name.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.emp_no.toLowerCase().includes(this.search.toLowerCase())
    );
  }

  // getToolList_Only(process_id: any, type: any) {
  //   this.apiService.post('machine/getToolListOnly', {process_id, type})
  //   .subscribe(
  //     data => {
  //       //  console.log(data.message);
  //       this.locationList = data.data;
  //       this.inputs = data.data;
  //       //  this.inputs.push({ id: '', warehouse_name: '', warehouse_code:'' });
  //       this.filteredWarehouses = this.inputs;
  //       console.log('this.locationList:' + JSON.stringify(this.locationList));
  //     });
  // }
  getToolList_Only(process_id: any, type: any) {
    this.apiService.post('machine/getToolListOnly', { process_id, type }).subscribe(data => {
      const allTools = data.data;

      const preselected = this.preselectedTOOLs || [];
      const unselected = this.unselectedTOOLs || [];

      const preselectedIds = preselected.map(t => t.machine_id);
      const usedMachineIds = unselected.map(t => t.machine_id);

      let filteredTools: any[] = [];
      //alert(preselected.length)
      if (preselected.length === 0 && usedMachineIds.length === 0) {
        // Case 1: First process_id – show all tools
        filteredTools = allTools;
      } else if (preselected.length > 0) {
        // Case 2: Show only preselected tools
        filteredTools = allTools.filter(tool => preselectedIds.includes(tool.machine_id));
      } else {
        // Case 3: Exclude tools already used in other process_ids
        filteredTools = allTools.filter(tool =>
          !usedMachineIds.includes(tool.machine_id) || preselectedIds.includes(tool.machine_id)
        );
      }

      this.locationList = filteredTools;
      this.inputs = filteredTools;
      this.filteredWarehouses = filteredTools;

      console.log('Filtered Tools (merged logic):', this.filteredWarehouses);
      this.cdr.detectChanges();
    });
  }
  //getMachineList_Only
  getMachineList_Only(process_id: any, type: any) {
    this.apiService.post('machine/getToolListOnly', { process_id, type }).subscribe(data => {
      const allMachines = data.data;

      const preselected = this.preselectedTOOLs || [];      // Rename if you refactor
      const unselected = this.unselectedTOOLs || [];

      const preselectedIds = preselected.map(m => m.machine_id);
      const usedMachineIds = unselected.map(m => m.machine_id);

      let filteredMachines: any[] = [];

      if (preselected.length === 0 && usedMachineIds.length === 0) {
        // Case 1: First process_id – show all machines
        filteredMachines = allMachines;
      } else if (preselected.length > 0) {
        // Case 2: Show only preselected machines
        filteredMachines = allMachines.filter(machine => preselectedIds.includes(machine.machine_id));
      } else {
        // Case 3: Exclude machines already used in other process_ids
        filteredMachines = allMachines.filter(machine =>
          !usedMachineIds.includes(machine.machine_id) || preselectedIds.includes(machine.machine_id)
        );
      }

      this.locationList = filteredMachines;
      this.inputs = filteredMachines;
      this.filteredWarehouses = filteredMachines;

      console.log('Filtered Machines (merged logic):', this.filteredWarehouses);
      this.cdr.detectChanges();
    });
  }
  //getOperationLink_Machine
  getOperationLink_Machine(process_id: any, type: any) {
    this.apiService.post('operations/getMachines', { process_id, type }).subscribe(data => {
      const allMachines = data.data;

      const preselected = this.preselectedTOOLs || [];      // Rename if you refactor
      const unselected = this.unselectedTOOLs || [];

      const preselectedIds = preselected.map(m => m.machine_id);
      const usedMachineIds = unselected.map(m => m.machine_id);

      let filteredMachines: any[] = [];

      if (preselected.length === 0 && usedMachineIds.length === 0) {
        // Case 1: First process_id – show all machines
        filteredMachines = allMachines;
      } else if (preselected.length > 0) {
        // Case 2: Show only preselected machines
        filteredMachines = allMachines.filter(machine => preselectedIds.includes(machine.machine_id));
      } else {
        // Case 3: Exclude machines already used in other process_ids
        filteredMachines = allMachines.filter(machine =>
          !usedMachineIds.includes(machine.machine_id) || preselectedIds.includes(machine.machine_id)
        );
      }

      this.locationList = filteredMachines;
      this.inputs = filteredMachines;
      this.filteredWarehouses = filteredMachines;

      console.log('Filtered Machines (merged logic):', this.filteredWarehouses);
      this.cdr.detectChanges();
    });
  }
  getAll(process_id: any, type: any) {
    this.apiService.post('operations/getMachines', { process_id, type })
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


  getById(id) {
    this.apiService.get('machine/' + id)
      .subscribe(
        data => {
          //  console.log(data.message);
          return data.data;

        });
  }
  refreshBomDetails() {
    // Emit event to notify parent component that BOM details should be cleared
    this.refreshBom.emit();
    console.log('BOM Details have been cleared.');
    this.activeModal.close();
  }
  // chooseWhse() {
  //   console.log('selected_chk:', [...this.selectedItems]);

  //   if (this.selectedItems.length === 0) {
  //     alert('Please select at least one.');
  //     return;
  //   }

  //   this.selectedWarehouse.emit([...this.selectedItems]); // Emit the array of selected items
  //   console.log('Emitted Selected Items:', [...this.selectedItems]);

  //   this.activeModal.close();
  // }
  async chooseWhse2() {
    console.log('selected_chk:', this.selectedItems);
    if (this.selectedItems.length == 0) {
      alert('Please select atleast one.');
      return;
    }

    this.apiService.get('machine/' + this.selectedItems)
      .subscribe(
        data => {
          //  console.log(data.message);

          const items = data.data;
          items.process_id = this.process_id;
          this.selectedWarehouse.emit(items);
          //  this.activeModal.close();
        });

  }
  onSubmitForm() {
    //alert(this.method)
    if (this.method == "Single") {
      this.openAddWhseModal();
    }
    else if (this.method == "multipleSelect") {
      this.chooseWhse();
    }
  }

  chooseWhse1(model: any) {
    //alert(1);
    // this.additemComponent.selectedWarehouse(model);
    // this.selectedWarehouse.emit(model);/
    this.selectedWarehouse.emit([model]);
    console.log("model", model);
    this.activeModal.close();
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

    const modalRef = this.modal.open(AddopertaionComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    // const modalRef =  this.modalService.showStaticModal('lg','Add Item', AddwarehouseComponent);
    // modalRef.componentInstance.filteredWarehouses.subscribe((warehouse: any) => {
    //   this.getAll();
    // });
  }
  chooseWhse() {
    //alert(1)
    console.log('selected_chk:', [...this.selectedItems]);

    if (this.selectedItems.length === 0) {
      alert('Please select at least one.');
      return;
    }

    this.selectedWarehouse.emit([...this.selectedItems]); // Emit the array of selected items
    console.log('Emitted Selected Items:', [...this.selectedItems]);

    this.activeModal.close();
  }
  closeModal() {
    this.activeModal.close();
    // Remove objects with empty id and name properties
    //this.locationList = this.locationList.filter((location: { id: any; name: string; }) => location.id !== "" && location.name !== "");

    //console.log(' this.locationLit----:',  this.locationList)
    // this.warehouseService.setStateList(this.locationList);
  }

}
