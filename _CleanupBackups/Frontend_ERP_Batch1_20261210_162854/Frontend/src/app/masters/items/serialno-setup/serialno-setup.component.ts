import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { AlertService } from 'src/app/_services/alert.service';
import { ApiService } from 'src/app/_services/api.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ItemsComponent } from '../items.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';

interface DocumentRow {
  id: string;
  unique_id: string;
  doc_no: string;
  item_no: string;
  item_name: string;
  warehouse_code: string;
  warehouse_name: string;
  total_needed: number;
  total_created: number;
  remaining_created: number;
  is_selected: boolean;
  createdBatches: CreatedBatch[];
}

interface CreatedBatch {
  mfr_serial_no: string;
  serial_no: string;
  lot_no: string;
  expiration_date: string;
  mfr_date: string;
  admission_date: string;
  mfr_warranty_start: string;
  mfr_warranty_end: string;
  location: string;
  details: string;
}

@Component({
  selector: 'app-serialno-setup',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './serialno-setup.component.html',
  styleUrls: ['./serialno-setup.component.scss']
})
export class SerialnoSetupComponent {
  title: string = "Serial Numbers - Setup";
  model: any = {};
  loading = false;
  returnUrl: string | undefined;

  @Input() itemId: DocumentRow[] = [];
  @Input() parent_id: any;
  @ViewChild('f') ngForm: NgForm;
  @Output() updateItemBatchesSerialNo = new EventEmitter<DocumentRow[]>();
  btnName = "Ok";

  documentRows: DocumentRow[] = [];
  // selectedItems: DocumentRow = { 
  //   id: '', unique_id: '', doc_no: '', item_no: '', item_name: '', 
  //   warehouse_code: '', warehouse_name: '', total_needed: 0, 
  //   total_created: 0, remaining_created: 0, is_selected: false, 
  //   createdBatches: [] 
  // };
  selectedItems: any = []

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private parentComponent: ItemsComponent,
    private toastr: ToastrService,
    private mService: NgbModal,
    public activeModal: NgbActiveModal,
    private masterService: MasterdataService,
    private alertService: AlertService,
  ) { }

  ngOnInit() {
    console.log("itemId:", this.itemId);
    this.documentRows = this.itemId;
    this.title = "Serial Numbers - Setup";
    this.btnName = this.itemId.length === 0 ? "Save" : "Update";

    if (this.itemId.length > 0) {
      this.initializeSelectedItem();
    }
  }

  initializeSelectedItem() {
    let item = this.documentRows.find(rowitem => rowitem.is_selected == true);
   
    console.log(`item:`, item);
    let total_needed = item.total_needed;
    let createdBatches_length = item.createdBatches.length;

    if (createdBatches_length < total_needed) {
      for (let index = 0; index < total_needed - createdBatches_length; index++) {
        item.createdBatches.push(this.createEmptyBatch());
      }
    } else if (createdBatches_length > total_needed) {
      item.createdBatches.splice(total_needed);
    }
    this.selectedItems = item;
    // const selected = this.documentRows.find(row => row.is_selected);
    // if (selected) {
    //   this.selectedItems = { ...selected };
    //   // this.updateCreatedBatches();
    //   // this.updateTotalCreated();
    // }
  }

  updateCreatedBatches() {
    let total_needed = this.selectedItems.total_needed;
    let createdBatches_length = this.selectedItems.createdBatches.length;

    if (createdBatches_length < total_needed) {
      for (let index = 0; index < total_needed - createdBatches_length; index++) {
        this.selectedItems.createdBatches.push(this.createEmptyBatch());
      }
    } else if (createdBatches_length > total_needed) {
      this.selectedItems.createdBatches.splice(total_needed);
    }
  }

  createEmptyBatch(): CreatedBatch {
    return {
      mfr_serial_no: '', serial_no: '', lot_no: '', expiration_date: '',
      mfr_date: '', admission_date: '', mfr_warranty_start: '',
      mfr_warranty_end: '', location: '', details: ''
    };
  }

  send() {
    console.log("serialdataModel:", this.documentRows);
     const allRowsFilled = this.documentRows.every(item => item.remaining_created === 0);

    if (!allRowsFilled) {
      this.alertService.showAlert('Warning', 'Please fill all required quantities', 'warning');
      return;
    }
    this.updateItemBatchesSerialNo.emit(this.documentRows);
    this.activeModal.close();
  }

  saveFormsubmit(f: NgForm) {
    console.log("serialdataModel:", this.documentRows);
    this.updateItemBatchesSerialNo.emit(this.documentRows);
    this.activeModal.close();
  }

  getTotalCreatedQty(): number {
    let total_created = this.selectedItems.createdBatches.filter(batch => batch.mfr_serial_no).length;
    this.selectedItems.total_created = total_created;
    this.selectedItems.remaining_created = this.selectedItems.total_needed - total_created;
    return total_created;
  }

  updateTotalCreated() {
    this.getTotalCreatedQty();
    this.updateDocumentRows();
  }



  toggleSelected(event: any, item: DocumentRow, index: any) {
    this.documentRows.forEach(rowitem => rowitem.is_selected = false);
    item.is_selected = true;
    // this.selectedItems = { ...item };
    console.log(`item:`, item);
    let total_needed = item.total_needed;
    let createdBatches_length = item.createdBatches.length;

    if (createdBatches_length < total_needed) {
      for (let index = 0; index < total_needed - createdBatches_length; index++) {
        item.createdBatches.push(this.createEmptyBatch());
      }
    } else if (createdBatches_length > total_needed) {
      item.createdBatches.splice(total_needed);
    }
    this.selectedItems = item;
    // this.updateTotalCreated();
    // this.updateCreatedBatches();

  }


  get activeItems() {
    const active = this.documentRows.find(rowitem => rowitem.is_selected == true);
    return active.createdBatches;
  }

  updateBatch(sserial: any, index: number, field: string, value: any) {
    // Update the specific field
    sserial[field] = value;

    // Recalculate totals
     const total_created = this.selectedItems.createdBatches.filter(
      batch => batch.mfr_serial_no != null && batch.mfr_serial_no !== ''
    ).length;

    this.selectedItems.total_created = Number(total_created);
    this.selectedItems.remaining_created = Number(this.selectedItems.total_needed) - Number(total_created);
    // Optional: Update parent/document if needed
    // this.updateDocumentRows();
  }

   
  updateDocumentRows() {
    const index = this.documentRows.findIndex(row => row.unique_id === this.selectedItems.unique_id);
    if (index !== -1) {
      this.documentRows[index] = { ...this.selectedItems };
    }
    console.log("documentRows:", this.documentRows);
  }
}
