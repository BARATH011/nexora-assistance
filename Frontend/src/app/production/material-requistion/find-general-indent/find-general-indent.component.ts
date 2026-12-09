import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { format } from 'date-fns';

@Component({
  selector: 'app-find-general-indent',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './find-general-indent.component.html',
  styleUrl: './find-general-indent.component.scss'
})
export class FindGeneralIndentComponent{

  tableHeaders = [
    { key: 'mrg_id', display: 'Indent No' },
    { key: 'created_at', display: 'Indent Date', format:'dateFormat' },
    { key: 'ProductCode', display: 'Product Code' },
    { key: 'ProductName', display: 'Product Name' },
    { key: 'OperationID', display: 'Operation ID' },
    { key: 'OperationName', display: 'Operation Name' },
    { key: 'ItemCode', display: 'Item Code' },
    { key: 'ItemName', display: 'Item Name' },
    { key: 'BaseQty', display: 'Base Qty' },
    { key: 'indent_qty', display: 'Indent Qty' },
    { key: 'IssueQty', display: 'Issue Qty' },
    { key: 'BalanceQty', display: 'Balance Qty' },
  ];

  buttonConfig = [];

  loading = false;
  title: any = "Find General Indent Details";
  returnUrl: string | undefined;
  btnName = "Choose";

  model: any = {};
  @Input() item_listed: any;
  @Output() selectedIndent: EventEmitter<any> = new EventEmitter<any>();
  inputs: { id: any, first_name: string, last_name: string, emp_no: string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;
  @Input() type: any = "GeneralIndent_list";
  @Input() wo_id: any;
  @Input() method: any = "multipleSelectItems";

  selectedItems: number[] = [];
  indentList: any = [];
  modalRef: any;
  search: any;
  filteredIndents: any[];
  selectedIndentItems: any[];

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
    public activeModal: NgbActiveModal
  ) {
    this.filteredIndents = this.inputs;
    this.selectedIndentItems = [];
  }

  ngOnInit() {
    this.masterService.getDataList().subscribe(dataList => {
      this.filteredIndents = dataList;
    });

    if (this.type == "getGeneralIndent_details") {
      this.getGeneralIndentDetails(this.item_listed, this.wo_id);
    } else {
      this.getAllGeneralIndents(this.item_listed);
    }
  }

  handleSelectedItems(selectedItems: any[]): void {
    console.log('Selected Items in Parent Component:', selectedItems);
    this.selectedItems = selectedItems;
  }

  filterIndents() {
    this.filteredIndents = this.inputs.filter(indent =>
      indent.first_name.toLowerCase().includes(this.search.toLowerCase()) ||
      indent.last_name.toLowerCase().includes(this.search.toLowerCase()) ||
      indent.emp_no.toLowerCase().includes(this.search.toLowerCase())
    );
  }

  getAllGeneralIndents(item_listed: any) {
    this.apiService.get('productionmrg')
      .subscribe(
        data => {
          this.indentList = data.data;
          this.inputs = data.data;
          this.filteredIndents = this.inputs;
          console.log('this.indentList:' + JSON.stringify(this.indentList));
        },
        error => {
          this.toastr.error('Error fetching general indents');
          console.error('Error:', error);
        }
      );
  }

  getGeneralIndentDetails(item_listed: any, wo_id: any) {
    this.apiService.get('productionmrg/getGeneralIndentDetails/' + item_listed + '/' + wo_id)
      .subscribe(
        data => {
          this.indentList = data.data;
          this.inputs = data.data;
          this.filteredIndents = this.inputs;
          console.log('this.indentList:' + JSON.stringify(this.indentList));
        },
        error => {
          this.toastr.error('Error fetching general indent details');
          console.error('Error:', error);
        }
      );
  }

  chooseIndent() {
    console.log('selected_chk:', this.selectedItems);
    if (this.selectedItems.length == 0) {
      alert('Please select at least one item.');
      return;
    }

    const selectedFilteredItems = this.filteredIndents.filter((item: any) =>
      this.selectedItems.includes(item.id)
    );
    console.log("selectedFilteredItems", selectedFilteredItems);

    this.selectedIndent.emit(this.selectedItems);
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
    this.selectedIndent.emit(this.selectedItems);
  }

  openAddIndentModal() {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'xl'
    };

    // const modalRef = this.modal.open('AddGeneralIndentComponent', modalOptions);
    // modalRef.componentInstance.modalRef = modalRef;
  }

  closeModal() {
    this.activeModal.close();
  }
}