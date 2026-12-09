import { Component, ElementRef, EventEmitter, Input, Output, SimpleChanges, ViewChild, TemplateRef, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ItemsComponent } from '../items.component';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindwhseComponent } from '../../warehouses/findwhse/findwhse.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { AlertService } from 'src/app/_services/alert.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { TabService } from 'src/app/_services/tab.service';
import { FindcaComponent } from '../../accounts/findca/findca.component';
import { FindcostcenterComponent } from '../../costcenter/findcostcenter/findcostcenter.component';
import { AddManufactureComponent } from '../../manufacturers/add-manufacture/add-manufacture.component';
import { UsersService } from 'src/app/_services/users.service';
import { FindHsnCodeComponent } from '../../hsn-code/find-hsn-code/find-hsn-code.component';
import { Subject } from 'rxjs';
import { takeUntil, distinctUntilChanged, debounceTime } from 'rxjs/operators';
import { FinditemComponent } from '../finditem/finditem.component';
import { ItemUpdateService } from 'src/app/_services/item-update.service';
@Component({
  selector: 'app-additem',
  templateUrl: './additem.component.html',
  styleUrl: './additem.component.scss'
})
export class AdditemComponent implements OnInit, OnDestroy {
  @ViewChild('glAccountsModal') glAccountsModal: TemplateRef<any>;
  @ViewChild('searchInput') searchInput!: ElementRef;
  @ViewChild('f') ngForm: NgForm;

  // Destroy subject for cleanup
  private destroy$ = new Subject<void>();
  private isInitialized = false;
  private isLoadingItem = false;
  private currentItemId: number | null = null;
  tabHasError: { [key: number]: boolean } = {};
  headerHasError = false;
  searchIconActive = false;
  selected_whse: any = [{ id: '', warehouse_name: '', warehouse_code: '' }];
  warehouse_list: any = [];
  location_list: any = [];
  department_list: any = [];
  uploadProgress: number = 0;
  isImageUploading: boolean = false;
  imagePath: string = '';
  btnName: any;
  selectedItems: number[] = [];
  id: string;
  @Input() modelType: any = 'Card';
  @Input() modalRef: any;
  isCodeDisable: boolean;
  accounting_list: any;

  viewFiles(filepath: any) {
    let url = DattaConfig.fileUrl + "/" + filepath;
    alert(url);
  }

  fileUrl = DattaConfig.fileUrl;
  types = "items";

  model: any = {
    "id": "",
    "is_active": 1,
    "item_code": "Manual",
    "item_listed": "1,2,3",
    i_valuation_method_id: 1,
    accounts: [],
    "item_group_id": "1",
    sub_group_1_id: '',
    sub_group_2_id: '',
    "uom_group_id": "1",
    p_uom_name: '',
    s_uom_name: '',
    i_gl_account_id: 2,
    cost_center_id: '',
    cost_center_code: '',
    cost_center_name: '',
    hsn_code_id: '',
    hsn_code: '',
    hsn_description: '',
    installation_required: 0,
    "manage_itemby_id": "3",
    "product_image_url": '',
    "warehouse_list": [{ id: '', item_id: '', warehouse_id: '', is_locked: '', warehouse: { id: '', warehouse_code: '', warehouse_name: '' } }]
  };

  loading = false;
  returnUrl: string | undefined;
  @Input() branchList: any[];
  document_type_list: any;
  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  isReadOnly: boolean = true;
  print_flg: boolean;
  shippingtype_list: any;
  is_disabled: boolean = false;
  propertyList: any[] = [
    { id: 1, name: "Item property 1" },
    { id: 2, name: "Item property 2" },
    { id: 3, name: "Item property 3" },
    { id: 4, name: "Item property 4" },
    { id: 5, name: "Item property 5" }
  ];
  sg1Search = ''; sg1Open = false; sg1HighlightedIndex = -1;
  sg2Search = ''; sg2Open = false; sg2HighlightedIndex = -1;
  sg3Search = ''; sg3Open = false; sg3HighlightedIndex = -1;
  mfgSearch = ''; mfgOpen = false; mfgHighlightedIndex = -1;
  vendorSearch = ''; vendorOpen = false; vendorHighlightedIndex = -1;

  activeNavId: number = 1;
  itemHistoryList: any[] = [];
  filteredItemHistoryList: any[] = [];
  itemHistoryLoading: boolean = false;
  itemHistoryLoaded: boolean = false;
  itemHistoryFromDate: string = '';
  itemHistoryToDate: string = '';
  itemHistoryDocType: string = '';
  itemHistoryWarehouseId: any = '';
  itemHistoryDocTypes: string[] = [
    'Material Issue',
    'Material Receipt',
    'Purchase Receipt (GRPO)',
    'Purchase Credit Memo',
    'Sales Delivery',
    'Sales Credit Memo'
  ];
  // --- History tab state (new, isolated) ---
  poHistoryList: any[] = [];
  filteredPoHistoryList: any[] = [];
  poHistoryLoading: boolean = false;
  poHistoryLoaded: boolean = false;
  poHistoryFromDate: string = '';
  poHistoryToDate: string = '';
  poHistoryDocType: string = '';
  poHistoryDocTypes: string[] = [
    'Purchase Order',
    'Purchase Receipt (GRPO)',
    'Purchase Invoice',
    'Purchase Return'
  ];

  // --- Pagination state (Item History tab) ---
  itemHistoryPage: number = 1;
  itemHistoryPageSize: number = 25;
  itemHistoryPageSizeOptions: number[] = [10, 25, 50, 100];

  // --- Pagination state (PO History tab) ---
  poHistoryPage: number = 1;
  poHistoryPageSize: number = 25;
  poHistoryPageSizeOptions: number[] = [10, 25, 50, 100];

  editorModules = {
    toolbar: [
      ['bold', 'italic', 'underline', 'strike'],
      ['blockquote', 'code-block'],
      ['link', 'image', 'video', 'formula'],
      [{ 'header': 1 }, { 'header': 2 }],
      [{ 'list': 'ordered' }, { 'list': 'bullet' }],
      [{ 'script': 'sub' }, { 'script': 'super' }],
      [{ 'indent': '-1' }, { 'indent': '+1' }],
      [{ 'direction': 'rtl' }],
      [{ 'size': ['small', false, 'large', 'huge'] }],
      [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
      [{ 'color': [] }, { 'background': [] }],
      [{ 'font': [] }],
      [{ 'align': [] }],
      ['clean']
    ]
  };

  currency_list: any;
  group_list: any;
  bp_type_list: any;
  payment_term_list: any;
  price_list: any;
  dunning_term_list: any;
  cc_type_list: any;
  effective_discount_group_list: any;
  effective_price_list: any;
  priority_list: any;
  branch_list: any;
  industry_list: any;
  country_list: any;
  payment_block_list: any;
  allocation_code_list: any;
  vendor_list: any;
  item_groups_list: any;
  sub_group_1_list: any = [];
  sub_group_2_list: any = [];
  sub_group_3_list: any = [];
  uom_groups_list: any;
  manufacturers_list: any;
  manage_itemby_list: any;
  customs_groups_list: any;
  tax_groups_list: any;
  valuation_method_list: any = [];
  gl_accounts_list: any;
  planning_method_list: any = [];
  procurement_method_list: any = [];
  issue_method_list: any;
  order_intervals_list: any;
  manage_mehtod_list: any = ["On Every Transcation"];
  errors: Array<string> = [];

  iconButtonConfig = [
    {
      name: 'Back',
      onclickevent: () => this.back()
    }
  ]

  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5;
  editMode: boolean = false;

  public userPermissions: any = {};
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  selectedFile: File;
  product_flg: boolean = false;
  manual_flg: boolean = false;
  uploadedImage: string | null = null;
  isInventorySelected = false;
  isAssetSelected = false;
  enable_product_image: any = 0;
  showPoHistoryTab: boolean = false;


  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private parentComponent: ItemsComponent,
    private toastr: ToastrService,
    private mService: NgbModal,
    private masterService: MasterdataService,
    private alertService: AlertService,
    private userAccessService: UserAccessService,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private userService: UsersService,
    private itemUpdateService: ItemUpdateService,
  ) {
    this.enable_product_image = this.userService.getEnableProductImage();

    // PO History tab restricted to specific users only
    const currentUserId = this.userService.getLoggedInUserId();
    this.showPoHistoryTab = currentUserId !== null && [1, 21].includes(currentUserId);
  }

  ngOnInit() {
    console.log('AdditemComponent menuId:', this.menuId);
    // Prevent multiple initializations
    if (this.isInitialized) return;
    this.isInitialized = true;

    this.loadDropdownData();
  }

  ngOnChanges(changes: SimpleChanges) {
    // Handle input changes if needed
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadDropdownData() {
    this.apiService.get('items/getDropdownData')
      .pipe(takeUntil(this.destroy$))
      .subscribe(data => {
        this.processDropdownData(data.data);
        this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);

        this.getGLAccountsTableData().then(() => {
          this.getMeuData(this.menuId);
          this.resolveItemIdAndSetup();
        });
      });
  }

  private resolveItemIdAndSetup() {
    if (this.itemId) {
      // ItemId provided via Input
      this.setupMode(this.itemId);
    } else {
      // Check route params once
      this.route.params
        .pipe(takeUntil(this.destroy$), distinctUntilChanged())
        .subscribe(params => {
          const id = params['id'];
          if (id && id !== this.currentItemId) {
            this.setupMode(id);
          } else if (!id && !this.editMode) {
            this.setupMode(null);
          }
        });
    }
  }

  private processDropdownData(dataList: any) {
    this.shippingtype_list = dataList?.shippingtype_list;
    this.currency_list = dataList?.currency_list;
    this.group_list = dataList?.group_list;
    this.bp_type_list = dataList?.bp_type_list;
    this.payment_term_list = dataList?.payment_term_list;
    this.price_list = dataList?.price_list;
    this.dunning_term_list = dataList?.dunning_term_list;
    this.cc_type_list = dataList?.cc_type_list;
    this.effective_discount_group_list = dataList?.effective_discount_group_list;
    this.effective_price_list = dataList?.effective_price_list;
    this.priority_list = dataList?.priority_list;
    this.branch_list = dataList?.branch_list;
    this.industry_list = dataList?.industry_list;
    this.country_list = dataList?.country_list;
    this.payment_block_list = dataList?.payment_block_list;
    this.allocation_code_list = dataList?.allocation_code_list;
    this.vendor_list = dataList?.vendor_list;
    this.item_groups_list = dataList?.item_groups_list;

    this.sub_group_1_list = dataList?.sub_group_1_list || [];
    this.sub_group_2_list = dataList?.sub_group_2_list || [];
    this.sub_group_3_list = dataList?.sub_group_3_list || [];

    this.uom_groups_list = dataList?.uom_groups_list;
    this.manufacturers_list = dataList?.manufacturers_list;
    this.manage_itemby_list = dataList?.manage_itemby_list;
    this.customs_groups_list = dataList?.customs_groups_list;
    this.tax_groups_list = dataList?.tax_groups_list;
    this.order_intervals_list = dataList?.order_intervals_list;
    this.planning_method_list = dataList?.planning_method_list;
    this.procurement_method_list = dataList?.procurement_method_list;
    this.issue_method_list = dataList?.issue_method_list;
    this.gl_accounts_list = dataList?.gl_accounts_list;
    this.valuation_method_list = dataList?.valuation_method_list;
    this.warehouse_list = dataList?.warehouse_list;
    this.location_list = dataList?.location_list;
    this.department_list = dataList?.department_list;

    this.loadWhse();
    this.accounting_list = dataList?.accounting_list;

    this.accounting_list?.forEach((item: any) => {
      item.account_id = item.id;
      item.account_no = '';
      item.account_name = '';
      item.id = '';
    });

    if (!Array.isArray(this.model.accounts)) {
      this.model.accounts = [];
    }
    if (this.model.accounts.length === 0 && this.accounting_list) {
      this.model.accounts = this.accounting_list;
    }

    setTimeout(() => {
      this.prefillSubGroupLabels();
    }, 0);
  }

  setupMode(id: any) {
    if (!id) {
      this.btnName = "Save";
      this.editMode = false;
      this.isCodeDisable = false;
      this.resetModel();
    } else {
      if (this.currentItemId === id && this.editMode) return;
      this.btnName = "Update";
      this.isCodeDisable = true;
      this.editMode = true;
      this.getItemData(id);
    }
  }

  private resetModel() {
    this.model = {
      "id": "",
      "is_active": 1,
      "item_code": "Manual",
      "item_listed": "1,2,3",
      i_valuation_method_id: 1,
      accounts: this.accounting_list ? [...this.accounting_list] : [],
      "item_group_id": "1",
      sub_group_1_id: '',
      sub_group_2_id: '',
      sub_group_3_id: '',
      "uom_group_id": "1",
      p_uom_name: '',
      s_uom_name: '',
      i_gl_account_id: 2,
      cost_center_id: '',
      cost_center_code: '',
      cost_center_name: '',
      hsn_code_id: '',
      hsn_code: '',
      hsn_description: '',
      installation_required: 0,
      "manage_itemby_id": "3",
      "product_image_url": '',
      "warehouse_list": [{
        id: '',
        item_id: '',
        warehouse_id: '',
        is_locked: false,
        is_default: false,
        stock_available: 0,
        item_cost: 0,
        warehouse: {
          id: '',
          warehouse_code: '',
          warehouse_name: ''
        }
      }]
    };
    this.uploadedImage = null;
  }
  async loadWhse() {
    // Check if warehouse_list exists and is properly initialized
    if (!this.model.warehouse_list || this.model.warehouse_list.length === 0) {
      if (this.warehouse_list && this.warehouse_list.length > 0) {
        this.model.warehouse_list = this.warehouse_list.map((warehouse: any) => ({
          id: '',
          item_id: this.model.id || '',
          warehouse_id: warehouse.id,
          is_locked: false,
          is_default: false,
          stock_available: 0,
          item_cost: 0,
          warehouse: warehouse,
        }));
        if (this.model.warehouse_list.length > 0) {
          this.model.warehouse_list[0].is_default = true;
        }
      } else {
        // Ensure at least one empty row
        const whse_list = this.model.warehouse_list?.filter((existingItem: any) =>
          existingItem.warehouse_id && existingItem.warehouse_id !== ''
        );

        if (!whse_list || whse_list.length === 0) {
          this.model.warehouse_list = [{
            id: '',
            item_id: '',
            warehouse_id: '',
            is_locked: '',
            stock_available: 0,
            item_cost: 0,
            warehouse: {
              id: '',
              warehouse_code: '',
              warehouse_name: ''
            }
          }];
        }
      }
    }
  }
  send() {
    this.ngForm.onSubmit(undefined);
  }

  checkTabErrors(f: NgForm) {
    this.tabHasError = {};

    // Header (above the tabs)
    this.headerHasError = ['item_code', 'item_no', 'name', 'uom_group_id', 'item_listed']
      .some(c => !!f.controls[c]?.invalid);

    // Tab 1 - General
    this.tabHasError[1] = !!(
      (f.controls['manufacturer']?.invalid) ||
      (f.controls['msdc']?.invalid) ||
      (f.controls['manage_itemby_id']?.invalid)
    );

    // Tab 2 - Purchasing
    this.tabHasError[2] = !!(f.controls['p_uom_name']?.invalid);

    // Tab 3 - Sales
    this.tabHasError[3] = !!(f.controls['s_uom_name']?.invalid);

    // Tab 4 - Inventory
    this.tabHasError[4] = !!(f.controls['i_gl_account_id']?.invalid);
  }

  saveFormsubmit(f: NgForm) {
    this.checkTabErrors(f);
    const errorTabs: string[] = [];
    if (this.headerHasError) errorTabs.push('Item Header');
    if (this.tabHasError[1]) errorTabs.push('General');
    if (this.tabHasError[2]) errorTabs.push('Purchasing');
    if (this.tabHasError[3]) errorTabs.push('Sales');
    if (this.tabHasError[4]) errorTabs.push('Inventory');

    if (errorTabs.length > 0) {
      this.toastr.error(
        `Please fill required fields in: ${errorTabs.join(', ')}`,
        'Validation Error'
      );

      // Jump to the first tab that has an error (only if the header itself is fine)
      const firstErrorTab = [1, 2, 3, 4].find(t => this.tabHasError[t]);
      if (firstErrorTab && !this.headerHasError) {
        this.activeNavId = firstErrorTab;
      }
      return; // stop here, don't save
    }

    let dataModel = this.model;
    let itemId = this.model.id;
    if (itemId === "") {
      this.saveItem(dataModel);
    } else {
      this.updateItem(dataModel);
    }
  }

  onCheckboxChange(event: any, value: number): void {
    let selected = this.model.item_listed
      ? this.model.item_listed.split(',').map((x: string) => x.trim()).filter((x: string) => x)
      : [];

    if (event.target.checked) {
      if (value === 1) {
        selected = selected.filter(x => x !== '4');
      }
      if (value === 4) {
        selected = selected.filter(x => x !== '1');
      }
      if (!selected.includes(value.toString())) {
        selected.push(value.toString());
      }
    } else {
      selected = selected.filter(x => x !== value.toString());
    }
    this.model.item_listed = selected.join(',');
  }

  isAssetItemSelected(): boolean {
    const selected = this.model.item_listed ? this.model.item_listed.split(',').map((x: string) => x.trim()) : [];
    return selected.includes('4');
  }

  isCheckboxSelected(value: number): boolean {
    const selected = this.model.item_listed ? this.model.item_listed.split(',').map((x: string) => x.trim()) : [];
    return selected.includes(value.toString());
  }

  getItemData(item_id: number) {
    if (this.isLoadingItem && this.currentItemId === item_id) return;
    this.isLoadingItem = true;
    this.currentItemId = item_id;

    this.apiService.get('items/' + item_id)
      .pipe(takeUntil(this.destroy$))
      .subscribe(data => {
        // Clean null values to empty strings
        const cleanedData = this.cleanNullValues(data.data);
        this.model = cleanedData;

        // this.model = data.data;
        this.model.hsn_code_id = this.model.hsn_code_id || '';
        this.model.hsn_code = this.model.hsn_code || '';
        this.model.hsn_description = this.model.hsn_description || '';
        this.model.installation_required = this.model.installation_required ? 1 : 0;


        // Map warehouse_stocks to warehouse_list format
        if (this.model.warehouse_stocks && this.model.warehouse_stocks.length > 0) {
          this.model.warehouse_list = this.model.warehouse_stocks.map((stock: any) => ({
            id: stock.item_warehouse_id || '',
            item_id: stock.item_id || this.model.id,
            warehouse_id: stock.warehouse_id,
            is_locked: stock.is_locked || false,
            is_default: stock.is_default == 1 || stock.is_default === true,
            stock_available: stock.stock_available || 0,
            item_cost: stock.item_cost || 0,
            committed_qty: stock.committed_qty || 0,
            ordered_qty: stock.ordered_qty || 0,
            sailing_qty: stock.sailing_qty || 0,
            sailing_qty_1: stock.sailing_qty_1 || 0,
            sailing_qty_2: stock.sailing_qty_2 || 0,
            container_dispatch_date_1: stock.container_dispatch_date_1 || null,
            container_arrival_date_1: stock.container_arrival_date_1 || null,
            container_dispatch_date_2: stock.container_dispatch_date_2 || null,
            container_arrival_date_2: stock.container_arrival_date_2 || null,
            warehouse: {
              id: stock.warehouse_id,
              warehouse_code: stock.warehouse_code || '',
              warehouse_name: stock.warehouse_name || ''
            }
          }));
        } else if (this.warehouse_list && this.warehouse_list.length > 0) {
          // If no warehouse_stocks, initialize with all warehouses
          this.model.warehouse_list = this.warehouse_list.map((warehouse: any) => ({
            id: '',
            item_id: this.model.id,
            warehouse_id: warehouse.id,
            is_locked: false,
            is_default: false,
            stock_available: 0,
            item_cost: 0,
            committed_qty: 0,
            ordered_qty: 0,
            sailing_qty: 0,
            sailing_qty_1: 0,
            sailing_qty_2: 0,
            container_dispatch_date_1: null,
            container_arrival_date_1: null,
            container_dispatch_date_2: null,
            container_arrival_date_2: null,
            warehouse: warehouse
          }));
          if (this.model.warehouse_list.length > 0) {
            this.model.warehouse_list[0].is_default = true;
          }
        } else {
          // Default empty warehouse list
          this.model.warehouse_list = [{
            id: '',
            item_id: '',
            warehouse_id: '',
            is_locked: '',
            stock_available: 0,
            item_cost: 0,
            warehouse: {
              id: '',
              warehouse_code: '',
              warehouse_name: ''
            }
          }];
        }

        const imagePath = this.model.product_image_url || this.model.product_image;
        if (imagePath) {
          let cleanPath = imagePath.replace(/\\/g, '/');
          this.uploadedImage = DattaConfig.fileUrl + cleanPath;
        } else {
          this.uploadedImage = 'assets/images/noimage.png';
        }

        this.loadSubGroupsForEdit();

        if (this.accounting_list && this.accounting_list.length) {
          if (!Array.isArray(this.model.accounts)) {
            this.model.accounts = [];
          }
          if (this.model.accounts.length === 0) {
            this.model.accounts = this.accounting_list;
          }
        }

        this.isLoadingItem = false;
        setTimeout(() => {
          this.prefillSubGroupLabels();
        }, 300);
      });
  }

  isManageItemByDisabled(): boolean {
    return this.editMode && this.model.stock_available > 0;
  }



  loadSubGroupsForEdit() { }

  onItemGroupChange(item_group_id: any) { }

  onSubGroup1Change(sub_group_1_id: any) { }

  onSubGroup2Change(sub_group_2_id: any) { }
  onFileChange(event: any) {
    let files = event.target.files;
    if (files.length === 0 || !this.isValidFiles(files)) {
      this.loading = false;
      return;
    }
    this.uploadAttachments(this.model.id, event.target.files);
  }

  uploadAttachments(item_id: any, files: any[]) {
    this.loading = true;
    this.errors = [];

    if (files.length === 0 || !this.isValidFiles(files)) {
      this.loading = false;
      return;
    }

    const formData = new FormData();
    for (let j = 0; j < files.length; j++) {
      formData.append("files", files[j], files[j].name);
    }

    this.apiService.post('items/uploadAttachment/' + item_id, formData)
      .pipe(takeUntil(this.destroy$))
      .subscribe(data => {
        if (data.status == "success") {
          this.loading = false;
          this.toastr.success(data.message, 'Success');
          if (this.fileInput) {
            this.fileInput.nativeElement.value = '';
          }
          this.model.attachments_list = data.attachments_list;
        } else {
          this.toastr.error(data.message, 'Error');
        }
      });
  }

  private isValidFiles(files: any[]): boolean {
    if (files.length > this.maxFiles) {
      this.errors.push("Error: At a time you can upload only " + this.maxFiles + " files");
      return false;
    }
    this.isValidFileExtension(files);
    return this.errors.length === 0;
  }

  private isValidFileExtension(files: any[]) {
    var extensions = (this.fileExt.split(','))
      .map(function (x) { return x.toLocaleUpperCase().trim() });
    for (var i = 0; i < files.length; i++) {
      var ext = files[i].name.toUpperCase().split('.').pop() || files[i].name;
      var exists = extensions.includes(ext);
      if (!exists) {
        this.errors.push("Error (Extension): " + files[i].name);
      }
      this.isValidFileSize(files[i]);
    }
  }

  private isValidFileSize(file: any) {
    var fileSizeinMB = file.size / (1024 * 1000);
    var size = Math.round(fileSizeinMB * 100) / 100;
    if (size > this.maxSize)
      this.errors.push("Error (File Size): " + file.name + ": exceed file size limit of " + this.maxSize + "MB ( " + size + "MB )");
  }

  deleteFile(file_id: any, item_id: any) {
    this.apiService.post('items/deleteAttachment', { file_id: file_id, item_id: item_id, attach_type: 'items' })
      .pipe(takeUntil(this.destroy$))
      .subscribe(data => {
        if (data.status == "success") {
          this.loading = false;
          this.toastr.success(data.message, 'Success');
          if (this.fileInput) {
            this.fileInput.nativeElement.value = '';
          }
          this.model.attachments_list = data.attachments_list;
        } else {
          this.toastr.success(data.message, 'Error');
        }
      });
  }
  openAddWhseModal(index: any): void {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false
    };

    const modalRef = this.mService.open(FindwhseComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.selectedWarehouse.subscribe((warehouse: any) => {
      const exists = this.model.warehouse_list.some((item: any) =>
        item.warehouse_id == warehouse.id || item.warehouse?.id == warehouse.id
      );

      if (!exists) {
        this.model.warehouse_list[index] = {
          id: '',
          item_id: this.model.id,
          warehouse_id: warehouse.id,
          is_locked: false,
          is_default: false,
          stock_available: 0,
          item_cost: 0,
          warehouse: warehouse
        };
      } else {
        this.alertService.showAlert("Already Exists", "Please select another warehouse");
        return;
      }


      const hasEmptyRow = this.model.warehouse_list.some((item: any) =>
        !item.warehouse_id || item.warehouse_id === ''
      );

      if (!hasEmptyRow) {
        this.model.warehouse_list.push({
          id: '',
          item_id: '',
          warehouse_id: '',
          is_locked: false,
          is_default: false,
          stock_available: 0,
          item_cost: 0,
          warehouse: {
            id: '',
            warehouse_code: '',
            warehouse_name: ''
          }
        });
      }

      modalRef.close();
    });
  }
  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  toggleLock(event: any, item: any) {
    item = event.target.checked;
  }

  toggleDefault(event: any, item: any) {
    this.model.warehouse_list.forEach((warehouse: any) => {
      warehouse.is_default = false;
    });
    item.is_default = event.target.checked;
  }

  saveItem(model: any) {
    const cleanModel = JSON.parse(JSON.stringify(model));
    if (cleanModel.sub_group_1_id) {
      cleanModel.sub_group_1_id = Number(cleanModel.sub_group_1_id);
    }
    if (cleanModel.sub_group_2_id) {
      cleanModel.sub_group_2_id = Number(cleanModel.sub_group_2_id);
    }
    if (cleanModel.sub_group_3_id) {
      cleanModel.sub_group_3_id = Number(cleanModel.sub_group_3_id);
    }

    this.apiService.post('items/add', cleanModel)
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.itemUpdateService.notifyItemUpdated(data.data?.id);


            if (this.modalRef) {
              FinditemComponent.clearCache();
              this.modalRef.close({ success: true, data: data.data });

            } else {

              this.back();
              this.masterService.setItemsDataList(data.data);
              FinditemComponent.clearCache();
              this.modalService.close();
            }
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error => {
          console.error('Save error:', error);
          this.toastr.error('Save failed', 'Error');
        }
      );
  }

  updateItem(model: any) {
    let itemId = model.id;
    const cleanModel = { ...model };

    if (cleanModel.sub_group_1_id) {
      cleanModel.sub_group_1_id = Number(cleanModel.sub_group_1_id);
    }
    if (cleanModel.sub_group_2_id) {
      cleanModel.sub_group_2_id = Number(cleanModel.sub_group_2_id);
    }
    if (cleanModel.sub_group_3_id) {
      cleanModel.sub_group_3_id = Number(cleanModel.sub_group_3_id);
    }


    delete cleanModel.product_image_file;

    this.apiService.put(`items/update/${itemId}`, cleanModel)
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        data => {
          if (data.status == 'success') {
            this.toastr.success(data.message, 'Success');
            this.masterService.reloadItemsList();
            FinditemComponent.clearCache();
            this.itemUpdateService.notifyItemUpdated({
              item_id: itemId,
              item_no: cleanModel.item_no,
              msdc: cleanModel.msdc,
              name: cleanModel.name,
              item_group_id: cleanModel.item_group_id,
              manufacturer_id: cleanModel.manufacturer_id,
              p_prefered_vendor_id: cleanModel.p_prefered_vendor_id
            });
            if (this.modalRef) {
              this.modalRef.close({ success: true, data: data.data });
            } else {

              this.tabService.closeTab(this.tabId);
              this.modalService.close();
            }
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error => {
          console.error('Update error:', error);
          this.toastr.error('Update failed', 'Error');
        }
      );
  }

  changePriceList(price_list_id: any, item_id: any) {
    this.apiService.post('pricelist/getItemPriceByParentId', { price_list_id, item_id })
      .pipe(takeUntil(this.destroy$))
      .subscribe(data => {
        if (data.status == "success") {
          let dataList = data.data;
          this.model.unit_price = dataList?.price;
        } else {
          this.toastr.success(data.message, 'Error');
        }
      });
  }

  findRecord() {
    this.title = "View Items";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'items');
  }

  addNewRecord() {
    this.title = "Add Items";
    this.iconButtonService.addNewRecord('items');
  }

  previousRecord() {
    this.title = "View Purchase Invoice";
    this.iconButtonService.previousRecord(this.findNo, 'items');
  }

  nextRecord() {
    this.title = "View Purchase Invoice";
    this.iconButtonService.nextRecord(this.findNo, 'items');
  }

  firstRecord() {
    this.title = "View Purchase Invoice";
    this.iconButtonService.firstRecord('items');
  }

  async lastRecord() {
    this.title = "View Items";
    await this.iconButtonService.lastRecord(this.findNo, 'items');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'items');
  }

  async duplicateRecord() {
    this.title = "Add Items";
    await this.iconButtonService.duplicateRecord('items', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'items');
  }

  viewReport() {
    this.iconButtonService.viewReport(this.model, '');
  }

  back() {
    this.tabService.back('masters/items', this.tabId);
  }

  getNextItem(code_type: string) {
    if (code_type == "Manual") {
      this.model.item_no = '';
      this.manual_flg = false;
    } else {
      this.model.item_group_id = code_type;
      this.manual_flg = true;
      this.apiService.post('documentnumbering/getNextItem', { code_type: code_type, menu_id: this.menuId })
        .pipe(takeUntil(this.destroy$))
        .subscribe(data => {
          this.model.item_no = data.data;
        });
    }
  }

  getMeuData(menu_id: number) {
    this.apiService.get('documentnumbering/getByDocumentId/' + menu_id)
      .pipe(takeUntil(this.destroy$))
      .subscribe(data => {
        this.document_type_list = data.data;
      });
  }

  async getGLAccountsTableData() {
    try {
      const data = await this.apiService.get('warehouses/getDropdownData').toPromise();
      let accountList = data?.data?.accounting_list || [];
      this.model.accounts = accountList.map((item: any) => ({
        ca_account_id: null,
        ca_account_no: item.account_no || '',
        ca_account_name: item.account_name || '',
        id: item.id,
        name: item.name || '',
      }));
    } catch (error) {
      console.error("Error fetching GL accounts:", error);
    }
  }

  openGLAccountsModal() {
    this.mService.open(this.glAccountsModal, { size: 'lg', backdrop: 'static' });
  }

  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType, index);
    }
  }

  openAddModal(type: string, index: any = ''): void {
    if (type === "accounts") {
      const modalRef = this.mService.open(FindcaComponent, { size: 'lg' });
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.accounts[index].ca_account_id = item.id;
        this.model.accounts[index].account_no = item.account_no;
        this.model.accounts[index].account_name = item.account_name;
        modalRef.close();
      });
    } else if (type === "cost_center") {
      const modalRef = this.mService.open(FindcostcenterComponent, { size: 'lg' });
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.cost_center_id = item.id;
        this.model.cost_center_name = item.name;
        this.model.cost_center_code = item.cost_center;
        this.model.cost_center = item;
        modalRef.close();
      });
    } else if (type === "manufacturer") {
      const modalRef = this.mService.open(AddManufactureComponent, { size: 'lg' });
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.result.then(
        () => { this.loadDropdownData(); },
        () => { this.loadDropdownData(); }
      );
    } else if (type === "hsn_code") {
      const modalRef = this.mService.open(FindHsnCodeComponent, { size: 'lg' });
      modalRef.componentInstance.selectedHsnCode.subscribe((item: any) => {
        this.model.hsn_code_id = item.id;
        this.model.hsn_code = item.hsn_code;
        this.model.hsn_description = item.hsn_description;
        modalRef.close();
      });
    }
  }

  submitSelectedAccounts(modal: any) {
    const selectedAccounts = this.model.accounts.filter((account: any) => account.account_no);
    const result = selectedAccounts.map((account: any) => ({
      accountCode: account.account_no,
      accountName: account.account_name,
      glAccountName: account.name
    }));
    modal.close(result);
  }

  getFilePath(filename: string) {
    return this.fileUrl + "" + filename;
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;

    const file = input.files[0];

    const reader = new FileReader();
    reader.onload = () => {
      this.uploadedImage = reader.result as string;
    };
    reader.readAsDataURL(file);

    const formData = new FormData();
    formData.append('product_image_url', file);

    this.apiService.post('items/upload-image', formData)
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (response: any) => {
          if (response.status === 'success') {
            this.model.product_image_url = response.data.image_path;
            console.log('Image uploaded, URL saved:', this.model.product_image_url);
          }
        },
        (error) => {
          console.error('Image upload failed:', error);
          this.toastr.error('Failed to upload image', 'Error');
        }
      );
  }

  private cleanNullValues(obj: any): any {

    if (obj === null || obj === undefined || obj === "null") {
      return '';
    }
    if (typeof obj === 'number') {
      return obj;   // ← never convert numbers, keep 0 as 0
    }

    if (typeof obj === 'object') {
      const cleanedObj: any = Array.isArray(obj) ? [] : {};
      for (const key in obj) {
        if (obj.hasOwnProperty(key)) {
          cleanedObj[key] = this.cleanNullValues(obj[key]);
        }
      }
      return cleanedObj;
    }

    return obj;
  }


  get filteredSg1() {
    const s = this.sg1Search.toLowerCase();
    if (!s) return this.sub_group_1_list || [];
    return (this.sub_group_1_list || []).filter((x: any) =>
      x.name?.toLowerCase().startsWith(s)
    );
  }

  get filteredSg2() {
    const s = this.sg2Search.toLowerCase();
    if (!s) return this.sub_group_2_list || [];
    return (this.sub_group_2_list || []).filter((x: any) =>
      x.name?.toLowerCase().startsWith(s)
    );
  }

  get filteredSg3() {
    const s = this.sg3Search.toLowerCase();
    if (!s) return this.sub_group_3_list || [];
    return (this.sub_group_3_list || []).filter((x: any) =>
      x.name?.toLowerCase().startsWith(s)
    );
  }

  get filteredMfg() {
    const s = this.mfgSearch.toLowerCase();
    if (!s) return this.manufacturers_list || [];
    return (this.manufacturers_list || []).filter((x: any) =>
      x.name?.toLowerCase().startsWith(s)
    );
  }

  get filteredVendor() {
    const s = this.vendorSearch.toLowerCase();
    if (!s) return this.vendor_list || [];
    return (this.vendor_list || []).filter((x: any) =>
      x.name?.toLowerCase().includes(s)
    );
  }

  selectSg1(item: any) {
    this.model.sub_group_1_id = item.id;
    this.sg1Search = item.name;
    this.sg1Open = false;
  }

  selectSg2(item: any) {
    this.model.sub_group_2_id = item.id;
    this.sg2Search = item.name;
    this.sg2Open = false;
  }

  selectSg3(item: any) {
    this.model.sub_group_3_id = item.id;
    this.sg3Search = item.name;
    this.sg3Open = false;
  }

  onSg1Blur() { setTimeout(() => { this.sg1Open = false; this.sg1HighlightedIndex = -1; }, 200); }
  onSg2Blur() { setTimeout(() => { this.sg2Open = false; this.sg2HighlightedIndex = -1; }, 200); }
  onSg3Blur() { setTimeout(() => { this.sg3Open = false; this.sg3HighlightedIndex = -1; }, 200); }

  clearSg1() { this.model.sub_group_1_id = ''; this.sg1Search = ''; this.sg1Open = false; this.sg1HighlightedIndex = -1; }
  clearSg2() { this.model.sub_group_2_id = ''; this.sg2Search = ''; this.sg2Open = false; this.sg2HighlightedIndex = -1; }
  clearSg3() { this.model.sub_group_3_id = ''; this.sg3Search = ''; this.sg3Open = false; this.sg3HighlightedIndex = -1; }


  selectMfg(item: any) {
    this.model.manufacturer_id = item.id;
    this.mfgSearch = item.name;
    this.mfgOpen = false;
  }

  selectVendor(item: any) {
    this.model.p_prefered_vendor_id = item.id;
    this.vendorSearch = item.name;
    this.vendorOpen = false;
  }

  onMfgBlur() { setTimeout(() => { this.mfgOpen = false; this.mfgHighlightedIndex = -1; }, 200); }
  onVendorBlur() { setTimeout(() => { this.vendorOpen = false; this.vendorHighlightedIndex = -1; }, 200); }

  clearMfg() { this.model.manufacturer_id = ''; this.mfgSearch = ''; this.mfgOpen = false; this.mfgHighlightedIndex = -1; }
  clearVendor() { this.model.p_prefered_vendor_id = ''; this.vendorSearch = ''; this.vendorOpen = false; this.vendorHighlightedIndex = -1; }


  onItemNavChange(event: any) {
    if (event.nextId === 11 && this.model.id && !this.itemHistoryLoaded) {
      this.getItemHistory();
    }
    if (event.nextId === 99 && this.model.id && !this.poHistoryLoaded) {
      this.getPoHistory();
    }
  }

  getItemHistory(forceRefresh: boolean = false) {
    if (!this.model.id) return;

    this.itemHistoryLoading = true;
    this.apiService.get('items/getHistory/' + this.model.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (data: any) => {
          if (data.status === 'success') {
            this.itemHistoryList = data.data || [];
            this.itemHistoryLoaded = true;
            this.applyItemHistoryFilter();
          } else {
            this.toastr.error(data.message || 'Failed to load item history', 'Error');
          }
          this.itemHistoryLoading = false;
        },
        (error) => {
          console.error('Error loading item history:', error);
          this.itemHistoryLoading = false;
        }
      );
  }

  applyItemHistoryFilter() {
    this.itemHistoryPage = 1;
    let list = [...this.itemHistoryList];

    if (this.itemHistoryFromDate) {
      const from = new Date(this.itemHistoryFromDate);
      list = list.filter(h => h.document_date && new Date(h.document_date) >= from);
    }

    if (this.itemHistoryToDate) {
      const to = new Date(this.itemHistoryToDate);
      to.setHours(23, 59, 59, 999);
      list = list.filter(h => h.document_date && new Date(h.document_date) <= to);
    }

    if (this.itemHistoryDocType) {
      list = list.filter(h => h.doc_type === this.itemHistoryDocType);
    }

    if (this.itemHistoryWarehouseId) {
      list = list.filter(h => h.warehouse_id == this.itemHistoryWarehouseId);
    }

    // Recompute running stock for the filtered view
    let runningStock = 0;
    this.filteredItemHistoryList = list.map(h => {
      runningStock += (h.qty_in || 0) - (h.qty_out || 0);
      return { ...h, running_stock: runningStock };
    });
  }

  clearItemHistoryFilter() {
    this.itemHistoryFromDate = '';
    this.itemHistoryToDate = '';
    this.itemHistoryDocType = '';
    this.itemHistoryWarehouseId = '';
    this.applyItemHistoryFilter();
  }

  getItemTotalQtyIn(): number {
    return (this.filteredItemHistoryList || []).reduce((sum, h) => sum + (h.qty_in || 0), 0);
  }

  getItemTotalQtyOut(): number {
    return (this.filteredItemHistoryList || []).reduce((sum, h) => sum + (h.qty_out || 0), 0);
  }

  getItemClosingStock(): number {
    const list = this.filteredItemHistoryList || [];
    return list.length ? list[list.length - 1].running_stock : 0;
  }
  get pagedItemHistoryList(): any[] {
    const start = (this.itemHistoryPage - 1) * this.itemHistoryPageSize;
    return (this.filteredItemHistoryList || []).slice(start, start + this.itemHistoryPageSize);
  }

  get itemHistoryTotalPages(): number {
    return Math.max(1, Math.ceil((this.filteredItemHistoryList?.length || 0) / this.itemHistoryPageSize));
  }

  goToItemHistoryPage(page: number): void {
    if (page < 1 || page > this.itemHistoryTotalPages) return;
    this.itemHistoryPage = page;
  }

  onItemHistoryPageSizeChange(): void {
    this.itemHistoryPage = 1;
  }

  getItemDocBadgeClass(docType: string): string {
    if (!docType) return 'badge-default';
    if (docType.includes('Material Issue')) return 'badge-material-issue';
    if (docType.includes('Material Receipt')) return 'badge-material-receipt';
    if (docType.includes('Purchase Credit Memo')) return 'badge-purchase';
    if (docType.includes('Purchase')) return 'badge-purchase';
    if (docType.includes('Sales Credit Memo')) return 'badge-sales';
    if (docType.includes('Sales Delivery')) return 'badge-sales';
    if (docType.includes('Sales')) return 'badge-sales';
    return 'badge-default';
  }

  getItemStatusBadgeClass(status: string): string {
    if (!status) return 'badge-default';
    const s = status.toLowerCase();
    if (s.includes('open') || s.includes('pending')) return 'status-open';
    if (s.includes('closed') || s.includes('completed') || s.includes('posted')) return 'status-closed';
    if (s.includes('cancelled') || s.includes('void')) return 'status-cancelled';
    return 'badge-default';
  }

  viewItemHistoryDocument(h: any): void {
    if (!h || !h.doc_type || !h.doc_id) return;

    const docTypeMap: { [key: string]: string } = {
      'Material Issue': 'Material Issue',
      'Material Receipt': 'Material Receipt',
      'Purchase Receipt (GRPO)': 'Purchase Receipt',
      'Purchase Credit Memo': 'Purchase Credit Memo',
      'Sales Delivery': 'Sales Delivery',
      'Sales Credit Memo': 'Sales Credit Memo',
      'Stock Opening': 'Stock Opening',
    };

    const viewerDocType = docTypeMap[h.doc_type] || h.doc_type;
    this.modalService.viewDocument(viewerDocType, h.doc_id);
  }

  private prefillSubGroupLabels() {
    // Use setTimeout to ensure lists are populated before searching
    setTimeout(() => {
      if (this.model.sub_group_1_id && this.sub_group_1_list?.length) {
        const found = this.sub_group_1_list.find((x: any) => x.id == this.model.sub_group_1_id);
        if (found) this.sg1Search = found.name;
      }
      if (this.model.sub_group_2_id && this.sub_group_2_list?.length) {
        const found = this.sub_group_2_list.find((x: any) => x.id == this.model.sub_group_2_id);
        if (found) this.sg2Search = found.name;
      }
      if (this.model.sub_group_3_id && this.sub_group_3_list?.length) {
        const found = this.sub_group_3_list.find((x: any) => x.id == this.model.sub_group_3_id);
        if (found) this.sg3Search = found.name;
      }
      if (this.model.manufacturer_id && this.manufacturers_list?.length) {
        const found = this.manufacturers_list.find((x: any) => x.id == this.model.manufacturer_id);
        if (found) this.mfgSearch = found.name;
      }
      if (this.model.p_prefered_vendor_id && this.vendor_list?.length) {
        const found = this.vendor_list.find((x: any) => x.id == this.model.p_prefered_vendor_id);
        if (found) this.vendorSearch = found.name;
      }
    }, 500);
  }

  onSg1Keydown(event: KeyboardEvent) {
    const list = this.filteredSg1;
    if (!this.sg1Open || !list.length) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.sg1HighlightedIndex = Math.min(this.sg1HighlightedIndex + 1, list.length - 1);
        this.scrollSgIntoView('sg1', this.sg1HighlightedIndex);
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.sg1HighlightedIndex = Math.max(this.sg1HighlightedIndex - 1, 0);
        this.scrollSgIntoView('sg1', this.sg1HighlightedIndex);
        break;
      case 'Enter':
        event.preventDefault();
        if (this.sg1HighlightedIndex >= 0 && list[this.sg1HighlightedIndex]) {
          this.selectSg1(list[this.sg1HighlightedIndex]);
          this.sg1HighlightedIndex = -1;
        }
        break;
      case 'Escape':
        this.sg1Open = false;
        this.sg1HighlightedIndex = -1;
        break;
    }
  }

  onSg2Keydown(event: KeyboardEvent) {
    const list = this.filteredSg2;
    if (!this.sg2Open || !list.length) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.sg2HighlightedIndex = Math.min(this.sg2HighlightedIndex + 1, list.length - 1);
        this.scrollSgIntoView('sg2', this.sg2HighlightedIndex);
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.sg2HighlightedIndex = Math.max(this.sg2HighlightedIndex - 1, 0);
        this.scrollSgIntoView('sg2', this.sg2HighlightedIndex);
        break;
      case 'Enter':
        event.preventDefault();
        if (this.sg2HighlightedIndex >= 0 && list[this.sg2HighlightedIndex]) {
          this.selectSg2(list[this.sg2HighlightedIndex]);
          this.sg2HighlightedIndex = -1;
        }
        break;
      case 'Escape':
        this.sg2Open = false;
        this.sg2HighlightedIndex = -1;
        break;
    }
  }

  onSg3Keydown(event: KeyboardEvent) {
    const list = this.filteredSg3;
    if (!this.sg3Open || !list.length) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.sg3HighlightedIndex = Math.min(this.sg3HighlightedIndex + 1, list.length - 1);
        this.scrollSgIntoView('sg3', this.sg3HighlightedIndex);
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.sg3HighlightedIndex = Math.max(this.sg3HighlightedIndex - 1, 0);
        this.scrollSgIntoView('sg3', this.sg3HighlightedIndex);
        break;
      case 'Enter':
        event.preventDefault();
        if (this.sg3HighlightedIndex >= 0 && list[this.sg3HighlightedIndex]) {
          this.selectSg3(list[this.sg3HighlightedIndex]);
          this.sg3HighlightedIndex = -1;
        }
        break;
      case 'Escape':
        this.sg3Open = false;
        this.sg3HighlightedIndex = -1;
        break;
    }
  }

  onMfgKeydown(event: KeyboardEvent) {
    const list = this.filteredMfg;
    if (!this.mfgOpen || !list.length) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.mfgHighlightedIndex = Math.min(this.mfgHighlightedIndex + 1, list.length - 1);
        this.scrollSgIntoView('mfg', this.mfgHighlightedIndex);
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.mfgHighlightedIndex = Math.max(this.mfgHighlightedIndex - 1, 0);
        this.scrollSgIntoView('mfg', this.mfgHighlightedIndex);
        break;
      case 'Enter':
        event.preventDefault();
        if (this.mfgHighlightedIndex >= 0 && list[this.mfgHighlightedIndex]) {
          this.selectMfg(list[this.mfgHighlightedIndex]);
          this.mfgHighlightedIndex = -1;
        }
        break;
      case 'Escape':
        this.mfgOpen = false;
        this.mfgHighlightedIndex = -1;
        break;
    }
  }

  onVendorKeydown(event: KeyboardEvent) {
    const list = this.filteredVendor;
    if (!this.vendorOpen || !list.length) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.vendorHighlightedIndex = Math.min(this.vendorHighlightedIndex + 1, list.length - 1);
        this.scrollSgIntoView('vendor', this.vendorHighlightedIndex);
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.vendorHighlightedIndex = Math.max(this.vendorHighlightedIndex - 1, 0);
        this.scrollSgIntoView('vendor', this.vendorHighlightedIndex);
        break;
      case 'Enter':
        event.preventDefault();
        if (this.vendorHighlightedIndex >= 0 && list[this.vendorHighlightedIndex]) {
          this.selectVendor(list[this.vendorHighlightedIndex]);
          this.vendorHighlightedIndex = -1;
        }
        break;
      case 'Escape':
        this.vendorOpen = false;
        this.vendorHighlightedIndex = -1;
        break;
    }
  }

  private scrollSgIntoView(prefix: string, index: number) {
    setTimeout(() => {
      const el = document.getElementById(`${prefix}-item-${index}`);
      if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, 0);
  }
  getPoHistory(forceRefresh: boolean = false) {
    if (!this.model.id) return;
    this.poHistoryLoading = true;
    this.apiService.get('purchaseorder/getHistory/' + this.model.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (data: any) => {
          if (data.status === 'success') {
            this.poHistoryList = (data.data || []).filter((h: any) => h.doc_type === 'Purchase Order');
            this.poHistoryLoaded = true;
            this.applyPoHistoryFilter();
          } else {
            this.toastr.error(data.message || 'Failed to load PO history', 'Error');
          }
          this.poHistoryLoading = false;
        },
        (error) => {
          console.error('Error loading PO history:', error);
          this.poHistoryLoading = false;
        }
      );
  }

  applyPoHistoryFilter() {
    this.poHistoryPage = 1;
    let list = [...this.poHistoryList];

    if (this.poHistoryFromDate) {
      const from = new Date(this.poHistoryFromDate);
      list = list.filter(h => h.document_date && new Date(h.document_date) >= from);
    }
    if (this.poHistoryToDate) {
      const to = new Date(this.poHistoryToDate);
      to.setHours(23, 59, 59, 999);
      list = list.filter(h => h.document_date && new Date(h.document_date) <= to);
    }
    if (this.poHistoryDocType) {
      list = list.filter(h => h.doc_type === this.poHistoryDocType);
    }

    this.filteredPoHistoryList = list;
  }

  clearPoHistoryFilter() {
    this.poHistoryFromDate = '';
    this.poHistoryToDate = '';
    this.poHistoryDocType = '';
    this.applyPoHistoryFilter();
  }

  getPoDocBadgeClass(docType: string): string {
    if (!docType) return 'badge-default';
    if (docType.includes('Receipt')) return 'badge-material-receipt';
    if (docType.includes('Invoice')) return 'badge-purchase';
    if (docType.includes('Return')) return 'badge-material-issue';
    return 'badge-default';
  }

  getPoStatusBadgeClass(status: string): string {
    if (!status) return 'badge-default';
    const s = status.toLowerCase();
    if (s.includes('open') || s.includes('pending')) return 'status-open';
    if (s.includes('closed') || s.includes('completed') || s.includes('posted')) return 'status-closed';
    if (s.includes('cancelled') || s.includes('void')) return 'status-cancelled';
    return 'badge-default';
  }

  get pagedPoHistoryList(): any[] {
    const start = (this.poHistoryPage - 1) * this.poHistoryPageSize;
    return (this.filteredPoHistoryList || []).slice(start, start + this.poHistoryPageSize);
  }

  get poHistoryTotalPages(): number {
    return Math.max(1, Math.ceil((this.filteredPoHistoryList?.length || 0) / this.poHistoryPageSize));
  }

  goToPoHistoryPage(page: number): void {
    if (page < 1 || page > this.poHistoryTotalPages) return;
    this.poHistoryPage = page;
  }

  onPoHistoryPageSizeChange(): void {
    this.poHistoryPage = 1;
  }

  viewPoHistoryDocument(h: any): void {
    if (!h || !h.doc_id) return;
    this.modalService.viewDocument('Purchase Orders', h.doc_id);
  }
}
