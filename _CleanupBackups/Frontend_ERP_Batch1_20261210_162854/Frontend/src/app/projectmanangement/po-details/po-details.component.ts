import { ChangeDetectorRef, Component, EventEmitter, Input, NgZone, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';

import { ToastrService } from 'ngx-toastr';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { format } from 'date-fns';

@Component({
  selector: 'app-po-details',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './po-details.component.html',
  styleUrl: './po-details.component.scss'
})
export class PoDetailsComponent {
  options = {  excel:true, title:'Job Costing Details - Reports', is_grandTotal :true  };
  title: any = "PO Used Details";
  model: any = {
    name: '',
    start_time: '',
    end_time: '',
    is_active: true
  };
  btnName: any = "Ok";
  loading = false;
  returnUrl: string | undefined;
  @Input() project_id: any;
  @Input() cost_center_id: any;
  @Input() itemId: any = { id: "", branch_code: "", branch_name: "" };
  // @Output() saveItem = new EventEmitter<any>();
  // @Output() updateItem = new EventEmitter<any>();
  branchComonent: any;
  @ViewChild('f') ngForm: NgForm;
  country_list: any;
  location_list: any;
  accounting_list: any;
  order_intervals_list: any;
  uom_group_list: any;
  procurement_method_list: any;
  valuation_method_list: any;
  planning_method_list: any;
  issue_method_list: any;
  gl_accounts_list: any;
  uom_groups_list: any;
  searchIconActive: boolean;
  isTimeValid: boolean = true; // to track time validity
  tableHeaders = [
    // {key:'id', display:'#'},
    { key: 'order_no', display: 'PO Number', format: 'view', onclick: (item: any) => this.viewDocument(item) },
    { key: 'order_date', display: 'PO Date', format: 'dateFormat' },
    { key: 'supplier_code', display: 'Supplier Code' },
    { key: 'supplier_name', display: 'Supplier Name' },
    // { key: 'project_code', display: 'Project Code' },
    // { key: 'project_name', display: 'Project Name' },
    // { key: 'cost_center_code', display: 'Cost Center Code' },
    // { key: 'cost_center_name', display: 'Cost Center Name' },
    { key: 'cost_center_value', display: 'Cost Center Value', format: 'numberFormat' },
  ];
  dataList: any = [];
  project: any;
  cost_center: any;
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private mService: NgbModal,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
  ) { }

  ngOnInit() {



    this.getItemData(this.project_id, this.cost_center_id);

  }


  send() { this.ngForm.onSubmit(undefined); }
  saveBranchFormsubmit(f: NgForm) {


  }



  getItemData(project_id: any, cost_center_id: any) {
    this.apiService.post('purchaseorder/getCostcenterValueByProject', { project_id, cost_center_id })
      .subscribe(
        data => {
          this.dataList = data.data;
          this.project = data.project;
          this.cost_center = data.cost_center;
          //this.model.selected_whse = [];
        }
      );
  }



  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  viewDocument(item: any) {

    this.modalService.viewDocument('Purchase Orders', item.document_id);
  }

}

