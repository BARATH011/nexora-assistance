import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { AddCostProfitCenterComponent } from '../add-cost-profit-center/add-cost-profit-center.component';
import { FindDistributionRulesComponent } from '../../distribution-rules/find-distribution-rules/find-distribution-rules.component';

@Component({
  selector: 'app-find-cost-profit-center',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './find-cost-profit-center.component.html',
  styleUrl: './find-cost-profit-center.component.scss'
})
export class FindCostProfitCenterComponent {

  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'cost_center_code', display: 'Code' },
    { key: 'name', display: 'Cost/Profit Center Name' },
    { key: 'sort_code', display: 'Group Code' },
  ];
  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseWhse1(item)
    }
  ];
  @Input() method: any = "Single";
  @Input() cost_head_id: any = 'All';
  @Input() method_type: any = "costprofit";
  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
  inputs: { id: any, first_name: string, last_name: string, emp_no: string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;

  selectedItems: number[] = [];
  loading = false;
  title: any = "Find Cost/Profit Center";
  returnUrl: string | undefined;
  btnName = "Distribute Rule";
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

    if (this.method == "Single") {
      this.btnName = "Ok"
    }
    else if (this.method == "multipleSelect") {
      this.btnName = "Choose"
    }
    if (this.method_type == "costprofit_distribution") {
      this.tableHeaders = [
        // {key:'id', display:'#' },
        { key: 'type', display: 'Type' },
        { key: 'code', display: 'Code' },
        { key: 'name', display: 'Name' },

      ];
      this.getAllCostProfitDistribution(this.cost_head_id);
    }
    else {
      this.tableHeaders = [
        // {key:'id', display:'#' },
        { key: 'cost_center_code', display: 'Code' },
        { key: 'name', display: 'Cost/Profit Center Name' },
        { key: 'sort_code', display: 'Group Code' },
      ];
      this.getAll(this.cost_head_id);
    }

    this.warehouseService.getBpprojectList().subscribe(dataList => {
      console.log("dataList:", dataList)
      this.filteredWarehouses = dataList;
    });

  }

  handleSelectedItems(selectedItems: number[]): void {
    console.log('Selected Items received from app-data-table:', selectedItems); // Debugging
    this.selectedItems = selectedItems; // Update parent `selectedItems`
  }

  filterWarehouses() {
    this.filteredWarehouses = this.inputs.filter(warehouse =>
      warehouse.first_name.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.last_name.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.emp_no.toLowerCase().includes(this.search.toLowerCase())
    );
  }


  getAllCostProfitDistribution(cost_head_id: any) {
    let url = "";

    url = 'costprofitcenter/getAllCostProfitDistribution/' + cost_head_id;

    this.apiService.get(url)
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

  getAll(cost_head_id: any) {
    let url = "";
    if (cost_head_id == 'All') {
      url = 'costprofitcenter';
    }
    else {
      url = 'costprofitcenter/getByCostHead/' + cost_head_id;
    }
    this.apiService.get(url)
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

  chooseWhse1(model: any) {
    // this.additemComponent.selectedWarehouse(model);
    this.selectedWarehouse.emit(model);
    console.log("model", model);
    this.activeModal.close();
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

  onSubmitForm() {
    if (this.method == "Single") {
      // this.openAddWhseModal();
      this.activeModal.close();
    }
    else if (this.method == "multipleSelect") {
      this.chooseWhse();
    }
  }

  openAddWhseModal() {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };

    const modalRef = this.modal.open(FindDistributionRulesComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    // const modalRef =  this.modalService.showStaticModal('lg','Add Item', AddwarehouseComponent);
    // modalRef.componentInstance.filteredWarehouses.subscribe((warehouse: any) => {
    //   this.getAll();
    // });
    //this.activeModal.close();
  }

  closeModal() {
    this.activeModal.close();

  }

}
