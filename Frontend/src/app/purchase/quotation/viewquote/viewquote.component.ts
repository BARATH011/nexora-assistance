import { AfterViewInit, Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';


import { MasterdataService } from 'src/app/_services/masterdata.service';

import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { WarehouseService } from 'src/app/_services/warehouse.service';

import { TreeNode } from 'src/app/_interface/tree-node';
import { LocationComponent } from 'src/app/masters/location/location.component';
import { StatesComponent } from 'src/app/masters/states/states.component';
import { WarehousesComponent } from 'src/app/masters/warehouses/warehouses.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { SalesempComponent } from 'src/app/masters/salesemp/salesemp.component';
import { AddpaytermsComponent } from 'src/app/masters/paymentterms/addpayterms/addpayterms.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { FindbppComponent } from 'src/app/masters/bpproject/findbpp/findbpp.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { AuthService } from 'src/app/_services/auth.service';
import { FindenquiryComponent } from '../../enquiry/findenquiry/findenquiry.component';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';



import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-viewquote',
  //   standalone:true,
  //  imports:[SharedModule],
  templateUrl: './viewquote.component.html',
  styleUrl: './viewquote.component.scss'
})
export class ViewquoteComponent {
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;


  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back()
  };
  fileUrl = DattaConfig.fileUrl;
  types = "purchase_quotation";
  title: any = "Purchase Quotation";
  model: any = {
    status: 'Open',
    buyer: { last_name: '', first_name: '' },
    owner: { last_name: '', first_name: '' }, remarks: '',
    items: [{
      id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
      discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
    }]
  };
  loading = false;
  
    type_list = [
  { id: 'Purchase', value: 'Trading' },
  { id: 'Project', value: 'Service' },
  { id: 'Internal Purchase', value: 'Internal Purchase' }
];
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  @Input() document_id: any;

  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  country_list: any;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  state_list: any = [];
  errors: Array<string> = [];
  item_service_type_list: any = [{ id: 'Item', name: 'Item' }, { id: 'Service', name: 'Service' },]
    ;
  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5; // 5MB
  editMode: boolean = false;
  accountData: any;
  sales_emp_list: any;
  location_list: any = [];
  items_list: any = [];
  btnName: any;
  searchIconActive: boolean;
  payment_terms_list: any;
  current_date = new Date();
  id: any;
  contact_person_list: any;
  grandTotal: any;
  uom_group_list: any;
  cost_center_list: any;
  item_list: any;
  status_list: any = [
    { id: 1, name: 'Open' },
    { id: 2, name: 'Closed' }
  ];
  tax_group_list: any;
  warehouse_list: any = [];
  userbranch_list: any;
  @Input('tabId') tabId!: number;
   cost_heads_list: any = [];
    currency_list: any;
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private parentComponent: WarehousesComponent,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private mService: NgbModal,
    private warehouseService: WarehouseService,
    private authService: AuthService,
    public activeModal: NgbActiveModal,
    private contextMenuService: ContextmenuService,
    private tabService: TabService,
  ) { }


  ngOnInit() {


    //  this.initializeContextMenus();

    this.authService.checkToken();
    this.route.params.subscribe(params => {

      if (Object.keys(params).length === 0) {
        this.id = '';
      } else {
        this.id = params['id'] || '';
      }

      console.log("branchId:", params);
      if (this.document_id == "") {
        this.title = "Purchase Quotation";
        this.btnName = "Save";
        this.getNextItem();

        let quotation_date = this.current_date.toISOString().slice(0, 10);
        this.model.quotation_date = quotation_date;
        this.model.document_date = quotation_date;
        this.model.valid_until = this.addOneMonth(this.current_date);
      }
      else {
        this.title = "Purchase Quotation";
        this.editMode = false;
        this.btnName = "Ok";
        this.getItemData(this.document_id);
        // setTimeout(() => {
        //   this.selectCountry(this.model.country_id);
        // }, 2000);
      }
    });
    this.getDropdownData();
    this.warehouseService.getLocationList().subscribe(dataList => {
      this.location_list = dataList;
    });
    this.warehouseService.getStateList().subscribe(dataList => {
      this.state_list = dataList;
    });
    this.warehouseService.getSalesempList().subscribe(dataList => {
      this.sales_emp_list = dataList;
    });
  }

  // ngAfterViewInit() {
  //   this.initializeContextMenus();
  // }

  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_quotation', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_quotation', this.model);
  }

  onRightClick(event: MouseEvent, item: any): void {
    event.preventDefault();
    if (this.contextMenuOptions) {
      this.contextMenu.show(event, item, this.contextMenuOptions);
    }
  }

  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    if (this.contextMainMenuOptions) {
      this.contextMenu.show(event, '', this.contextMainMenuOptions);
    }
  }


  onOptionSelected(data: any): void {
    const option = data.option;
    const item = data.item;
    console.log('Option selected item:', item);

    const action = this.actionMap[option.action];
    if (action) {
      action(item);
    } else {
      console.error(`Action '${option.action}' is not defined in the action map`);
    }
  }


  private actionMap: { [key: string]: (item: any) => void } = {
    openRelationshipMap: (item) => this.openRelationshipMap(item),
    delete: (item) => this.deleteEntry(item),
    cancel: (item) => this.cancelEntry(),
    close: (item) => this.closeEntry(),
    // Add more actions here
  };

  cancelEntry() {
    this.modalService.cancelEntry(this, "purchasequotation", this.model.id, (updatedList) => {
      console.log("updatedList:", updatedList);
      this.masterService.setPquoteDataList(updatedList);
    });
  }

  closeEntry() {
    this.modalService.closeEntry(this, "purchasequotation", this.model.id, (updatedList) => {
      this.masterService.setPquoteDataList(updatedList);
    });
  }

  deleteEntry(item: any) {

  }

  openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap("purchase_quotation", this.model.id, "purchase");
  }

  delete(item: any): void {
    // Handle delete action
    console.log('Delete action for item:', item);
  }
  getTaxRate(code: any): string {
    const uom = this.tax_group_list?.find(item => item.id == code);
    return uom ? uom.rate_percentage : '';
  }





  calculateTotal(item: any): number {
    const quantity = parseFloat(item.quantity) || 0;
    const unit_price = parseFloat(item.unit_price) || 0;
    const discount = parseFloat(item.discount) || 0;
    const tax_rate = parseFloat(item.tax_rate) || 0;
    let sub_total_amount = (quantity * unit_price);
    const tax_amount = sub_total_amount * tax_rate / 100;
    item.tax_amount = tax_amount;
    let total_amount = sub_total_amount - discount;
    return total_amount;
  }



  setNumberFormat(value: any, key: any): void {
    this.model[key] = this.formatNumber(value);
  }

  formatNumber(value: any): string {

    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(2);
      // return this.decimalPipe.transform(value, '1.2-2'); // Formats the number to 2 decimal places
    }
    return '';
  }


  addOneMonth(date: Date): string {
    const d = new Date(date);
    d.setMonth(d.getMonth() + 1);

    // Handle year increment if month addition crosses year boundary
    if (d.getMonth() !== (date.getMonth() + 1) % 12) {
      d.setDate(0);
    }

    return d.toISOString().slice(0, 10);
  }



  getNextItem() {
    this.apiService.get('purchasequotation/getNextItem')
      .subscribe(
        data => {
          this.model.quotation_no = data.data;
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('purchasequotation/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.sub_total = this.formatNumber(this.model.sub_total);
          this.model.discount = this.formatNumber(this.model.discount);
          this.model.tax = this.formatNumber(this.model.tax);
          this.model.round_off = this.formatNumber(this.model.round_off);
          this.model.total = this.formatNumber(this.model.total);
          // this.model.items.push({ id: '', item_no: '', quantity:'', unit_price:'',cog_distr_rule: "",
          // discount: 0.00,   distr_rule:'' ,    tax_code:'',    total:'',    uom_code:'', remarks:'', cost_center_id:'' });
          this.initializeContextMenus();
        }
      );
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.sales_emp_list = dataList?.sales_emp_list;
          this.payment_terms_list = dataList?.payment_terms_list;
          this.uom_group_list = dataList?.uom_group_list;
          this.location_list = dataList?.location_list;
          this.cost_center_list = dataList?.cost_center_list;
          this.item_list = dataList?.item_list;
          this.tax_group_list = dataList?.tax_group_list;
          this.warehouse_list = dataList?.warehouse_list;
          this.userbranch_list = dataList?.userbranch_list;
           this.currency_list = dataList?.currency_list;
           this.cost_heads_list = dataList?.cost_heads_list;
          //  console.log('this.country_list:'+JSON.stringify(this.country_list));
        });
  }

  getCurrencyName(item_id: any): string {
    const uom = this.currency_list?.find(item => item.id == item_id);
    return uom ? uom.name : '';
  }
  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  toggleLock(event: any, item: any) {
    item = event.target.checked; // Update item.is_locked with the new checkbox value
  }


  back() {
    // this.router.navigateByUrl('purchase/quotation');
    this.tabService.back('purchase/quotation', this.tabId);
    this.closeModel();
  }

  closeModel() {
    this.activeModal.close();
  }
  getTaxcodeName(item_id: any): string {
    if (item_id != "") {
      const uom = this.tax_group_list.find(item => item.id == item_id);
      return uom ? uom.name : '';
    }
    else {
      return '';
    }

  }

  getLocationName(item_id: any): string {
    if (item_id != "") {
      const uom = this.location_list?.find(item => item.id == item_id);
      return uom ? uom.name : '';
    }
    else {
      return '';
    }

  }

  getPaymenttermName(item_id: any): string {
    if (item_id != "") {
      const uom = this.payment_terms_list?.find(item => item.id == item_id);
      return uom ? uom.name : '';
    }
    else {
      return '';
    }

  }

  getCostcenterName(item_id: any): string {
    if (item_id != "") {
      const uom = this.cost_center_list?.find(item => item.id == item_id);
      return uom ? uom.name : '';
    }
    else {
      return '';
    }

  }

  getWarehouseName(item_id: any): string {
    if (item_id != "") {
      const uom = this.warehouse_list?.find(item => item.id == item_id);
      return uom ? uom.name : '';
    }
    else {
      return '';
    }

  }

  getUOMName(uom_code: any): string {
    const uom = this.uom_group_list?.find(uom => uom.id == uom_code);
    return uom ? uom.name : '';
  }

  getItemName(item_id: any): string {
    const uom = this.item_list?.find(item => item.id == item_id);
    return uom ? uom.name : '';
  }
  getStatus(status: any): string {

    const uom = this.status_list?.find(item => item.id == status);
    return uom ? uom.name : '';
  }

  closeModal() {
    this.activeModal.close();
  }

  viewApprovals(document_id) {
    const document_type = 'Purchase Quotation';
    this.modalService.viewApprovals(document_id, document_type);
  }


  getAuthorizerName() {
    return this.model.approvedBy.map((item) => item.authorizer_name).join(',<br>');;
  }

  getStageName() {
    const uniqueStageNames = [
      ...new Set(
        (this.model?.approvedBy || [])
          .filter((item) => item.status === "Approved") // Filter only approved items
          .map((item) => item.stage_name) // Extract stage_name
      ),
    ];
    return uniqueStageNames.join(',<br>');
  }

  getContactName(item_id: any): string {
    if (item_id != "") {
      const uom = this.model.vendor?.contactPersons.find(item => item.id == item_id);
      return uom ? uom.name : '';
    }
    else {
      return '';
    }

  }
  getCompanyName(item_id: any): string {
    const uom = this.userbranch_list?.find(item => item.id == item_id);
    return uom ? uom.name : '';
  }
      getCostHeadKey(costHeadId: number): string {
    return `cost_head_${costHeadId}`;
  }

  getCostHeadCode(costHeadId: number): string {
    return `cost_head_${costHeadId}_code`;
  }

  getCostHeadType(costHeadId: number): string {
    return `cost_head_${costHeadId}_type`;
  }

  getPurchaseTypeDisplay(purchaseTypeId: string): string {
  if (!purchaseTypeId) return '';
  
  
  const typeItem = this.type_list.find(item => item.id === purchaseTypeId);
  

  return typeItem ? typeItem.value : purchaseTypeId;
}

}

