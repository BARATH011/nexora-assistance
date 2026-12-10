import { Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChild, ViewChildren } from '@angular/core';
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
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { TabService } from 'src/app/_services/tab.service';
import { ViewpartnerComponent } from 'src/app/masters/businesspartner/viewpartner/viewpartner.component';


@Component({
  selector: 'app-vieworder',
  // standalone:true,
  // imports:[SharedModule],
  templateUrl: './vieworder.component.html',
  styleUrl: './vieworder.component.scss'
})
export class VieworderComponent {
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;


  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back()
  };
  fileUrl = DattaConfig.fileUrl;
  types = "purchase_order";
  title: any = "Purchase Order";
  model: any = {
    status: 'Open',
    owner: { last_name: '', first_name: '' }, remarks: '',
    items: [{
      id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
      discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
    }]
  };
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  @Input() document_id: any;

  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('containerInspectionBay') containerInspectionBay?: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  country_list: any;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  state_list: any = [];
  errors: Array<string> = [];
  item_service_type_list: any = [{ id: 'Item', name: 'Item' }, { id: 'Service', name: 'Service' },]
    ;
  type_list = [
    { id: 'Purchase', value: 'Trading' },
    { id: 'Project', value: 'Service' },
    { id: 'Internal Purchase', value: 'Internal Purchase' }
  ];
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
  userbranch_list: any;
  branchshowroom_list: any = [];
  @Input('tabId') tabId!: number;
  currency_list: any;
  warehouse_list: any = [];
  cost_heads_list: any = [];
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
    private iconButtonService: IconButtonService,
    private contextMenuService: ContextmenuService,
    private tabService: TabService,
  ) { }

  ngOnInit() {
    // this.initializeContextMenus();
    this.authService.checkToken();
    this.route.params.subscribe(params => {

      if (Object.keys(params).length === 0) {
        this.id = '';
      } else {
        this.id = params['id'] || '';
      }

      console.log("branchId:", params);
      if (this.document_id == "") {
        this.title = "Purchase Order";
        this.btnName = "Save";
        this.getNextItem();

        let quotation_date = this.current_date.toISOString().slice(0, 10);
        this.model.quotation_date = quotation_date;
        this.model.document_date = quotation_date;
        this.model.valid_until = this.addOneMonth(this.current_date);
      }
      else {
        this.title = "Purchase Order";
        this.editMode = false;
        this.btnName = "View Download PDF";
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
  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_orders', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_orders', this.model);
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
    this.modalService.cancelEntry(this, "purchaseorder", this.model.id, (updatedList) => {
      console.log("updatedList:", updatedList);
      this.masterService.setPorderDataList(updatedList);
    });
  }

  closeEntry() {
    this.modalService.closeEntry(this, "purchaseorder", this.model.id, (updatedList) => {
      this.masterService.setPorderDataList(updatedList);
    });
  }

  deleteEntry(item: any) {

  }

  openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap("purchase_order", this.model.id, "purchase");
  }

  delete(item: any): void {
    // Handle delete action
    console.log('Delete action for item:', item);
  }
  addInput(item: any) {
    const allItemsHaveIds = this.model.items.every(item => item.item_no != '');
    if (allItemsHaveIds) {
      this.model.items.push({
        id: '',
        item_no: '',
        quantity: '',
        unit_price: '',
        cog_distr_rule: '',
        discount: '',
        distr_rule: '',
        tax_code: '',
        total: '',
        uom_code: '',
        remarks: ''
      });

      // Update the grand total
      this.updateGrandTotal();
    }
  }


  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value
    this.model.items[index][field] = val;

    console.log('items:', this.model.items);
    this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    this.updateGrandTotal();
    if (field == "quantity") {
      let enquiry_quantity = this.model.items[index]['enquiry_quantity'];
      if (val >= enquiry_quantity) {
        this.model.items[index]['enquiry_status'] = 2;
      }
      else if (val < enquiry_quantity) {
        this.model.items[index]['enquiry_status'] = 1;
      }
    }
  }

  getTaxRate(code: any): string {
    const uom = this.tax_group_list.find(item => item.id == code);
    return uom ? uom.rate_percentage : '';
  }



  onchangeTaxcode(value: any, index: number, field: string) {
    console.log('items:', value);
    this.model.items[index]['tax_rate'] = this.getTaxRate(value);

    console.log('items:', value);
    this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    this.updateGrandTotal();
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

  updateGrandTotal(): void {
    let sub_total = this.model.items.reduce((sum, item) => {
      const itemTotal = parseFloat(item.total) || 0;
      console.log(`Item total: ${itemTotal}`);
      return sum + itemTotal;
    }, 0);
    console.log(this.model);

    let tax_amount = this.model.items.reduce((sum, item) => {
      const taxTotal = parseFloat(item.tax_amount) || 0;
      console.log(`Item total: ${taxTotal}`);
      return sum + taxTotal;
    }, 0);


    let round_off = parseFloat(this.model.round_off) || 0;
    let discount_percent = parseFloat(this.model.discount_percent) || 0;
    let discount = sub_total * (discount_percent / 100);
    let grandTotal = sub_total - discount + tax_amount - round_off;
    this.model.sub_total = this.formatNumber(sub_total);
    this.model.tax = this.formatNumber(tax_amount);
    this.model.discount = this.formatNumber(discount);
    this.model.total = this.formatNumber(grandTotal);
  }

  setNumberFormat(value: any, key: any): void {
    this.model[key] = this.formatNumber(value);
  }

  formatNumber(value: any): string {

    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(3);
      // return this.decimalPipe.transform(value, '1.2-2'); // Formats the number to 2 decimal places
    }
    return '';
  }


  addOneMonth(date: Date): string {
    const d = new Date(date);
    d.setMonth(d.getMonth() + 1);

    if (d.getMonth() !== (date.getMonth() + 1) % 12) {
      d.setDate(0);
    }

    return d.toISOString().slice(0, 10);
  }
  send() { this.ngForm.onSubmit(undefined); }
  saveFormsubmit(f: NgForm) {

    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = dataModel.id;

    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    }
    else {
      this.updateItem(dataModel);
    }
  }

  getNextItem() {
    this.apiService.get('purchaseorder/getNextItem')
      .subscribe(
        data => {
          this.model.quotation_no = data.data;
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('purchaseorder/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.initializeContextMenus();
        }
      );
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          var dataList = data.data;
          this.sales_emp_list = dataList?.sales_emp_list;
          this.payment_terms_list = dataList?.payment_terms_list;
          this.uom_group_list = dataList?.uom_group_list;
          this.location_list = dataList?.location_list;
          this.cost_center_list = dataList?.cost_center_list;
          this.item_list = dataList?.item_list;
          this.tax_group_list = dataList?.tax_group_list;
          this.userbranch_list = dataList?.userbranch_list;
          this.branchshowroom_list = dataList?.branchshowroom_list || [];
          this.currency_list = dataList?.currency_list;
          this.warehouse_list = dataList?.warehouse_list;
          this.cost_heads_list = dataList?.cost_heads_list;
        });
  }
  getCurrencyName(item_id: any): string {
    const uom = this.currency_list?.find(item => item.id == item_id);
    return uom ? uom.name : '';
  }

  getCurrencySymbol(): string {
    const code = this.getCurrencyName(this.model.currency_id);
    switch ((code || '').toUpperCase()) {
      case 'US DOLLAR': return '$';
      case 'EURO': return '€';
      case 'BRITISH POUND': return '£';
      default: return '';
    }
  }
  get isForeignCurrency(): boolean {
    const currencyCode = this.getCurrencyName(this.model.currency_id);
    return !!currencyCode && currencyCode.toUpperCase() !== 'INR';
  }

  getUnitPriceHeader(): string {
    const code = this.getCurrencyName(this.model.currency_id);
    switch ((code || '').toUpperCase()) {
      case 'US DOLLAR': return 'Unit Price in Dollar';
      case 'EURO': return 'Unit Price in Euro';
      case 'BRITISH POUND': return 'Unit Price in Pound';
      default: return 'Unit Price';
    }
  }

  getUnitPriceINR(item: any): number {
    const unitPrice = parseFloat(item.unit_price) || 0;
    const exchangeRate = parseFloat(this.model.exchange_rate) || 0;
    return unitPrice * exchangeRate;
  }

  getINRValue(item: any): number {
    const total = parseFloat(item.total) || 0;
    const exchangeRate = parseFloat(this.model.exchange_rate) || 0;
    return total * exchangeRate;
  }
  selectCountry(country_id: any) {

    for (var i = 0; i < this.country_list.length; i++) {
      if (this.country_list[i].id == country_id) {
        this.state_list = this.country_list[i]?.state_list;
      }
    }
  }

  saveItem(model: any) {

    this.apiService.post('purchasequotation/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
            this.back();
          }
          else {
            this.toastr.success(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('purchasequotation/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
            this.back();
          } else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  toggleLock(event: any, item: any) {
    item = event.target.checked;
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "vendor") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "Vendor";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.vendor = item;
        this.model.vendor_id = item.id;
        this.model.name = item.name;
        this.setDefaultContactPerson();
        modalRef.close();
      });
    }
    else if (type == "payment_terms") {
      const modalRef = this.mService.open(AddpaytermsComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
    }
    else if (type == "owner") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.owner = item;
        this.model.owner_id = item.id;
        modalRef.close();
      });
    }
    else if (type == "bp_project") {
      modalOptions = {
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindbppComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.bp_project = item;
        this.model.bp_project_id = item.id;

        modalRef.close();
      });
    }
    else if (type == "sales_emp") {
      modalOptions = {
        keyboard: false,
        size: 'xl'
      };
      modalRef = this.mService.open(SalesempComponent, modalOptions);
    }
    else if (type == "items") {
      modalOptions = {
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.item_listed = 3;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.items[index].item_no = item.item_no;
        this.model.items[index].item_id = item.id;
        this.model.items[index].quantity = 1;
        this.model.items[index].uom_code = item.uom_group_id;
        this.model.items[index].unit_price = item.unit_price;
        this.model.items[index].tax_code = item.p_tax_group_id;
        this.model.items[index].discount = 0.00;
        this.model.items[index].total = this.calculateTotal(this.model.items[index]);
        this.model.items[index].remarks = '';
        this.updateGrandTotal();

        this.addInput('');

        modalRef.close();
      });
    }
    else if (type == "enquiry") {
      modalRef = this.mService.open(FindenquiryComponent, modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('item:', item);
        this.getFindItemData(item, 'enquiry')
      });
    }
  }
  openAddLocationeModal(): void {
    const modalOptions: NgbModalOptions = {
      keyboard: false
    };

    const modalRef = this.mService.open(LocationComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  }
  openAddStatesModal(country_id: any): void {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false
    };

    const modalRef = this.mService.open(StatesComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.country_id = country_id;

  }
  setDefaultContactPerson(): void {
    const defaultContact = this.model.vendor.contactPersons.find((person: any) => person.is_default === 1);
    if (defaultContact) {
      this.model.contact_person_id = defaultContact.id;
    }
  }
  back() {
    this.tabService.back('purchase/order', this.tabId);
    this.closeModel();
  }
  closeModel() {
    this.activeModal.close();
  }
  getFindItemData(item_id: any, type: any) {
    let url = "";
    if (type == "enquiry") {
      url = 'purchaseenquiry';
    }
    else if (type == "quotation") {
      url = 'purchasequotation';
    }

    this.apiService.post(url, item_id)
      .subscribe(
        data => {
          let res = data.data;
          let id = res.id;
          console.log("res:", res);
          delete res.id;
          if (type == "enquiry") {
            delete res.enquiry_no;
            delete res.enquiry_date;

          }
          else if (type == "quotation") {
            delete res.quotaion_no;
            delete res.quotaion_date;
          }
          this.model.items = res;
          this.model.items.forEach(item => {
            item.enquiry_status = 2;
            if (type == 'enquiry') {
              item.base_id = item.enquiry_id;
              item.base_line_id = item.id;
            }
            else if (type == 'request') {
              item.base_id = item.request_id;
              item.base_line_id = item.id;
            }
            item.base_type = type;
            item.id = '';
          });
          this.model.remarks = "Based on Purchase " + type + " " + item_id + ".\n" + this.model.remarks || '';
          this.model.items.push({
            id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
            discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', enquiry_quantity: '', remarks: '', cost_center_id: ''
          });
          this.updateGrandTotal();
          console.log("Final items:", this.model);
        }
      );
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

  getTaxcodeName(item_id: any): string {
    if (item_id != "") {
      const uom = this.tax_group_list?.find(item => item.id == item_id);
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

  getContactName(item_id: any): string {
    if (item_id != "") {
      const uom = this.model.vendor?.contactPersons.find(item => item.id == item_id);
      return uom ? uom.name : '';
    }
    else {
      return '';
    }

  }

  closeModal() {
    this.activeModal.close();

  }

  viewReport() {
    this.iconButtonService.viewReport(this.model, '/reports/purchase-order');
  }

  viewApprovals(document_id) {
    const document_type = 'Purchase Orders';
    this.modalService.viewApprovals(document_id, document_type)
  }


  getAuthorizerName() {
    return this.model.approvedBy.map((item) => item.authorizer_name).join(',<br>');;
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

  getRemainingQty(item: any): number {
    const quantity = parseFloat(item.quantity) || 0;
    const received = (item.received_qty != null && item.received_qty !== '') ? (parseFloat(item.received_qty) || 0) : 0;
    const baseQty = Math.max(0, quantity - received);
    const readyStock = parseFloat(item.ready_stock) || 0;
    const sailingQty1 = parseFloat(item.sailing_qty_1) || 0;
    const sailingQty2 = parseFloat(item.sailing_qty_2) || 0;
    const remaining = baseQty - (readyStock + sailingQty1 + sailingQty2);
    return Math.max(0, remaining);
  }

  modalActiveTab: 'containers' | 'tracking' = 'containers';
  hoveredContainerNo: string | null = null;
  isContainerBayOpen: boolean = false;

  currentContainer: any = {
    container_no: '',
    arrival_date: '',
    selected_item_index: null,
    sailing_qty: null,
    remarks: ''
  };

  switchModalTab(tab: 'containers' | 'tracking'): void {
    this.modalActiveTab = tab;
  }

  toggleContainerBay(): void {
    this.isContainerBayOpen = !this.isContainerBayOpen;
    if (!this.isContainerBayOpen) {
      this.currentContainer.container_no = '';
    }
  }

  formatDisplayDate(dateVal: any): string {
    if (!dateVal) return '-';
    const str = String(dateVal).trim();
    if (!str || str === 'null' || str === 'undefined') return '-';
    if (/^\d{1,2}[\/-]\d{1,2}[\/-]\d{4}$/.test(str)) {
      const parts = str.split(/[\/-]/);
      return `${parts[0].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[2]}`;
    }
    const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (isoMatch) {
      const yyyy = isoMatch[1];
      const mm = isoMatch[2].padStart(2, '0');
      const dd = isoMatch[3].padStart(2, '0');
      return `${dd}/${mm}/${yyyy}`;
    }
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const yyyy = d.getFullYear();
      return `${dd}/${mm}/${yyyy}`;
    }
    return str;
  }

  get modalTitle(): string {
    return 'View Shipment & Container Details';
  }

  get shipmentOrigin(): { city: string, country: string, location: string, vendorName: string } {
    const vendor = this.model?.vendor || {};
    let city = vendor.city_name || vendor.city || '';
    let country = vendor.country_name || vendor.country || '';

    if (!city && vendor.billing_addresses && vendor.billing_addresses.length > 0) {
      city = vendor.billing_addresses[0].city_name || vendor.billing_addresses[0].city || '';
      country = country || vendor.billing_addresses[0].country_name || '';
    }
    if (!city && vendor.billing_address_details) {
      city = vendor.billing_address_details.city_name || vendor.billing_address_details.city || '';
      country = country || vendor.billing_address_details.country_name || '';
    }
    if (!country && vendor.country_id && this.country_list) {
      const foundCountry = this.country_list.find((c: any) => c.id == vendor.country_id);
      if (foundCountry) country = foundCountry.name;
    }

    const parts = [city, country].filter(p => !!p && p.trim() !== '');
    const location = parts.length > 0 ? parts.join(', ') : 'Vendor Origin';
    const vendorName = vendor.name || this.model?.name || 'Business Partner';

    return { city: city || 'Origin', country: country || '', location, vendorName };
  }

  get shipmentDestination(): { city: string, country: string, location: string } {
    return {
      city: 'Coimbatore',
      country: 'India',
      location: 'Coimbatore, Tamil Nadu, India'
    };
  }

  trackByContainerNo(index: number, bin: any): string {
    return bin?.container_no || index;
  }

  get containerBins(): any[] {
    const map = new Map<string, any>();
    (this.model?.sailing_items || []).forEach((s: any) => {
      const cNo = (s.container_no || '').trim();
      if (!cNo) return;
      const key = cNo.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          container_no: cNo,
          arrival_date: s.arrival_date || '',
          total_qty: 0,
          item_count: 0,
          items: []
        });
      }
      const bin = map.get(key);
      bin.total_qty += parseFloat(s.sailing_qty) || 0;
      bin.item_count += 1;
      bin.items.push(s);
      if (!bin.arrival_date && s.arrival_date) {
        bin.arrival_date = s.arrival_date;
      }
    });
    return Array.from(map.values());
  }

  getContainerTheme(index: number): any {
    const themes = [
      { base: '#1e40af', light: '#2563eb', dark: '#172554', highlight: '#60a5fa', name: 'Marine Blue' },
      { base: '#c2410c', light: '#ea580c', dark: '#7c2d12', highlight: '#fb923c', name: 'Terracotta' },
      { base: '#047857', light: '#059669', dark: '#064e3b', highlight: '#34d399', name: 'Evergreen' },
      { base: '#9f1239', light: '#be123c', dark: '#4c0519', highlight: '#fb7185', name: 'Crimson' },
      { base: '#334155', light: '#475569', dark: '#0f172a', highlight: '#94a3b8', name: 'Steel' },
      { base: '#4338ca', light: '#4f46e5', dark: '#312e81', highlight: '#818cf8', name: 'Indigo' }
    ];
    return themes[index % themes.length];
  }

  isContainerSelected(containerNo: string): boolean {
    return (this.currentContainer?.container_no || '').trim().toLowerCase() === (containerNo || '').trim().toLowerCase();
  }

  getContainerBackground(index: number): string {
    const theme = this.getContainerTheme(index);
    return `repeating-linear-gradient(90deg, ${theme.dark} 0px, ${theme.base} 3px, ${theme.light} 6px, ${theme.base} 9px, ${theme.dark} 12px)`;
  }

  selectContainerBin(containerNo: string): void {
    if (this.isContainerBayOpen && (this.currentContainer?.container_no || '').toLowerCase() === containerNo.toLowerCase()) {
      // Clicking the open container closes it
      this.isContainerBayOpen = false;
      this.currentContainer.container_no = '';
      return;
    }
    const bin = this.containerBins.find((b: any) => b.container_no.toLowerCase() === containerNo.toLowerCase());
    if (bin) {
      this.currentContainer = {
        container_no: bin.container_no,
        arrival_date: bin.arrival_date,
        selected_item_index: null,
        sailing_qty: null,
        remarks: ''
      };
      this.modalActiveTab = 'containers';
      this.isContainerBayOpen = true;
      setTimeout(() => {
        this.containerInspectionBay?.nativeElement?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
  }

  get activeContainerAllocations(): any[] {
    if (!this.model?.sailing_items) return [];
    const cNo = (this.currentContainer?.container_no || '').trim().toLowerCase();
    if (!cNo) return [];
    return this.model.sailing_items.filter((s: any) => (s.container_no || '').trim().toLowerCase() === cNo);
  }

  get activeContainerTotalQty(): number {
    return this.activeContainerAllocations.reduce((sum: number, s: any) => sum + (parseFloat(s.sailing_qty) || 0), 0);
  }

  openContainerModal(content: any, item?: any, mode = 'view', targetContainerNo?: string, initialTab: 'containers' | 'tracking' = 'containers'): void {
    this.modalActiveTab = initialTab;
    this.hoveredContainerNo = null;
    // Always closed initially - user must click a container to show its items!
    this.isContainerBayOpen = false;
    this.currentContainer = { container_no: '', arrival_date: '', total_qty: 0 };
    this.mService.open(content, { size: 'xl', centered: true, backdrop: 'static', keyboard: false });
  }

  getItemAllocations(item: any): any[] {
    if (!this.model?.sailing_items || !item?.item_id) return [];
    return this.model.sailing_items.filter((s: any) => s.item_id == item.item_id);
  }

  get totalContainerSailingQty(): number {
    if (!this.model?.sailing_items) return 0;
    return this.model.sailing_items.reduce((sum: number, s: any) => sum + (parseFloat(s.sailing_qty) || 0), 0);
  }

  getStageName() {
    const uniqueStageNames = [
      ...new Set(
        (this.model?.approvedBy || [])
          .filter((item) => item.status === "Approved")
          .map((item) => item.stage_name)
      ),
    ];
    return uniqueStageNames.join(',<br>');
  }

  getCompanyName(item_id: any): string {
    const uom = this.userbranch_list?.find(item => item.id == item_id);
    return uom ? uom.name : '';
  }

  getBranchName(branch_id: any): string {
    const branch = this.branchshowroom_list?.find((item: any) => item.id == branch_id);
    return branch ? branch.name : '';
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

  get activeItems() {
    return this.model.items?.filter((item: any) => !item.is_deleted) || [];
  }

  viewSupplierDetails(): void {
    const supplierId = this.model?.vendor_id || this.model?.vendor?.id;
    if (!supplierId) {
      return;
    }

    const modalRef = this.mService.open(ViewpartnerComponent, {
      size: 'xl',
      backdrop: 'static',
      keyboard: false,
    });

    modalRef.componentInstance.title = 'View Business Partner';
    modalRef.componentInstance.itemId = supplierId;
  }
}