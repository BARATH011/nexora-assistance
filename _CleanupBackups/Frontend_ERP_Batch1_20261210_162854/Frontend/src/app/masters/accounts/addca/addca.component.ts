import { NgForm } from '@angular/forms';
import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { AccountTreeNode } from 'src/app/_interface/tree-node';
import { Observable } from 'rxjs';
import { DecimalPipe } from '@angular/common';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { FindJournalentryComponent } from 'src/app/finance/journal-entry/find-journalentry/find-journalentry.component';
//import { FindJournalentryComponent } from '../find-journalentry/find-journalentry.component'; // ← adjust path if needed

@Component({
  selector: 'app-addca',
  templateUrl: './addca.component.html',
  styleUrl: './addca.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddcaComponent {
  @Input() selectedItems: any[] = [];
  model: any = { category_type: 2, currency_id: 0, is_active: 1 };
  loading: any = false;
  title: string = "Edit Chart of Accounts";
  @Input() itemId: any = '';

  treeData: any = [];
  parent_list: any;
  currency_list: any = [];

  constructor(
    private route:        ActivatedRoute,
    private router:       Router,
    private modal:        NgbModal,
    private modalService: ModalService,
    private apiService:   ApiService,
    private cdr:          ChangeDetectorRef,
    private zone:         NgZone,
    private toastr:       ToastrService
  ) { }

  ngOnInit() {
    this.getDropdownData();
    console.log("node_id", this.itemId);
    this.getAllTree(this.selectedItems);
    if (this.itemId != '') {
      this.getById(this.itemId);
    }
  }

  changeRadio(event: any) {
    let value = event.target.value;
    this.model.category_type = value;
  }

  getAllTree(parentIds: any) {
    console.log("parentIds:", parentIds);
    const selectedItemsArray = Array.from(parentIds);
    let testSe: Observable<any>;

    if (selectedItemsArray.length != 0) {
      console.log("parentIds:", selectedItemsArray);
      testSe = this.apiService.post('caccount/trees', { parent_id: selectedItemsArray });
    } else {
      testSe = this.apiService.get('caccount/trees');
    }

    testSe.subscribe(
      data => {
        this.treeData = data.data;
      });
  }

  getParentList(level: any): Promise<void> {
    return new Promise((resolve) => {
      this.apiService.get('caccount/parentBylevel/' + level)
        .subscribe(
          data => {
            this.parent_list = data.data;
            resolve();
          });
    })
  }

  onActiveStatusChange(status: number, event: any) {
    if (event.target.checked) {
      this.model.is_active = status;
    }
  }

  getById(node_id: any) {
    this.apiService.get('caccount/' + node_id)
      .subscribe(
        data => {
          this.model = data.data;
          console.log('this.model:' + JSON.stringify(this.model));
        });
  }

  isAccountTypeSelected(type: string): boolean {
    if (!this.model.account_type) return false;
    return this.model.account_type.includes(type);
  }

  onAccountTypeChange(type: string, event: any) {
    const isChecked = event.target.checked;
    let currentTypes: string[] = [];
    if (this.model.account_type && this.model.account_type !== '') {
      currentTypes = this.model.account_type.split(',').map((t: string) => t.trim()).filter((t: string) => t);
    }
    if (isChecked) {
      if (!currentTypes.includes(type)) { currentTypes.push(type); }
    } else {
      const index = currentTypes.indexOf(type);
      if (index > -1) { currentTypes.splice(index, 1); }
    }
    this.model.account_type = currentTypes.length > 0 ? currentTypes.join(',') : '';
    console.log('Updated account_type:', this.model.account_type);
  }

  selectedNode(node: any) {
    this.model = {};
    let level = node.level - 1;
    this.getParentList(level).then((result: any) => {
      this.model = { ...node };
      this.model.balance = this.formatNumber(this.model.balance);
    });
  }

  formatNumber(value: any): string {
    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(3);
    }
    return '';
  }

  changeLevel($event: any) {
    let level = $event.target.value;
    level = level - 1;
    this.getParentList(level);
  }

  // ── Open GL Ledger modal for the currently selected account ───────
  // model.id is the chart_accounts.id = gl_account_id in journal_entry_accounting

openGLLedger(): void {
  if (!this.model.id) {
    this.toastr.warning('Please save the account first', 'Warning');
    return;
  }

  const opts: NgbModalOptions = {
    size:     'xl',
    backdrop: 'static',
    keyboard: false,
    centered: true
  };

  const modalRef = this.modal.open(FindJournalentryComponent, opts);

  // Pass the account id as gl_account_id
  modalRef.componentInstance.gl_account_id = this.model.id;
  
  // Also update the title to reflect this is a GL Account Ledger
  modalRef.componentInstance.title = 'G/L Account Ledger';
}
  saveFormsubmit(f: NgForm) {
    let dataModel = this.model;
    console.log("dataModel:", dataModel);
    let itemId = dataModel.id;
    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    } else {
      this.updateItem(dataModel);
    }
  }

  saveItem(model: any) {
    this.apiService.post('caccount/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.treeData = data.data;
          } else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }

  updateItem(model: any) {
    let itemId = model.id;
    this.apiService.post('caccount/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.treeData = data.data;
          } else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }

  resetForm() {
    this.model = {};
    this.parent_list = [];
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          var dataList = data.data;
          this.currency_list = dataList?.currency_list;
        });
  }
}
