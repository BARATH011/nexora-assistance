import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { ViewJobcostingComponent } from '../view-jobcosting/view-jobcosting.component';
 
@Component({
  selector: 'app-view-logs',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './view-logs.component.html',
  styleUrl: './view-logs.component.scss'
})
export class ViewLogsComponent {
  
  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'revision_name', display: 'Revision No' },
    //{ key: 'operation', display: 'Operation' },
    { key: 'changedby_name', display: 'Changed By' },
    { key: 'changed_at', display: 'Revision Date', format: 'dateFormat' },
  ];
  buttonConfig = [
    {
      name: 'View',
      class: 'btn-primary',
      onclick: (item: any) => this.viewItem(item)
    }
  ];
  @Input() document_type:any;
  @Input() document_id: any;
  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
  inputs: { id: any, first_name: string, last_name: string, emp_no: string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;
   

  loading = false;
  title: any = "View Revision Logs";
  returnUrl: string | undefined;
  btnName = "Ok";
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

   
    this.getAll();
    this.warehouseService.getBpprojectList().subscribe(dataList => {
      console.log("dataList:", dataList)
      this.filteredWarehouses = dataList;
    });
    
  }

  filterWarehouses() {
    this.filteredWarehouses = this.inputs.filter(warehouse =>
      warehouse.first_name.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.last_name.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.emp_no.toLowerCase().includes(this.search.toLowerCase())
    );
  }

  getAll() {
    let url= '';
    if(this.document_type == "jobcosting")
    {
      url = 'jobcosting/getRevisionByJobcostId';
    }
    else  if(this.document_type == "jobtransmittal")
    {
      url = 'jobtransmittal/getRevisionByDocumentId';
    }
    else if(this.document_type == "salesorder" || this.document_type == "sales_order")
    {
      url = 'salesorder/getRevisionByDocumentId';
    }
    else if(this.document_type == "sales_quotation" || this.document_type == "salesquotation")
    {
      url = 'salesquotation/getRevisionByDocumentId';
    }
    else if(this.document_type == "delivery" || this.document_type == "salesdelivery" || this.document_type == "sales_delivery")
    {
      url = 'salesdelivery/getRevisionByDocumentId';
    }
    this.apiService.post(url, {document_id : this.document_id})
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



  viewItem(item) {
    
    // const modalOptions: NgbModalOptions = {
    //   //backdrop: 'static',
    //   keyboard: false,
    //   size: 'xl'
    // };

    // const modalRef = this.modal.open(ViewJobcostingComponent, modalOptions);
    // modalRef.componentInstance.modalRef = modalRef;
    // modalRef.componentInstance.document_id = item.record_id;
    // modalRef.componentInstance.revision_no = item.revision_no;
    let document_type = "";
     if(this.document_type == "jobcosting")
    {
      document_type = 'Job Costing';
    }
    else  if(this.document_type == "jobtransmittal")
    {
      document_type = 'Job Transmittal Sheet';
    }
    else if(this.document_type == "salesorder" || this.document_type == "sales_order")
    {
      document_type = "Sales Orders";
    }
    else if(this.document_type == "sales_quotation" || this.document_type == "salesquotation")
    {
      document_type = "Sales Quotation";
    }
    else if(this.document_type == "delivery" || this.document_type == "salesdelivery" || this.document_type == "sales_delivery")
    {
      document_type = "Sales Delivery";
    }
    this.modalService.viewRevisionDocument(document_type, item.record_id, item.revision_no);
   
  }

  closeModal() {
    this.activeModal.close();
    // Remove objects with empty id and name properties
    //this.locationList = this.locationList.filter((location: { id: any; name: string; }) => location.id !== "" && location.name !== "");

    //console.log(' this.locationLit----:',  this.locationList)
    // this.warehouseService.setStateList(this.locationList);
  }

}
