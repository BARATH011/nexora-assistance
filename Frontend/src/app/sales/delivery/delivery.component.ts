import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { AddenquiryComponent } from '../enquiry/addenquiry/addenquiry.component';
import { ViewdeliveryComponent } from './viewdelivery/viewdelivery.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { AdddeliveryComponent } from './adddelivery/adddelivery.component';
import { TabService } from 'src/app/_services/tab.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { ExportChoiceService } from 'src/app/_services/export-choice.service';
import { UsersService } from 'src/app/_services/users.service';
import { BpViewHandoffService } from 'src/app/_services/bp-view-handoff.service';
import { AddpartnerComponent } from 'src/app/masters/businesspartner/addpartner/addpartner.component';

@Component({
  selector: 'sales-delivery',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './delivery.component.html',
  styleUrl: './delivery.component.scss'
})
export class DeliveryComponent {

  rowBtnConfig = [
    // {
    //   name: 'Edit',
    //   class: 'btn-primary',
    //   onclick: (item: any) => this.editItem(item)
    // },
    // {
    //   name: 'View',
    //   class: 'btn-info',
    //   onclick: (item: any) => this.viewItem(item)
    // },
  ];
  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'delivery_no', display: 'Delivery No' },
    {
      key: 'name',
      display: 'Name',
      format: 'codeIconName',
      getCode: (item: any) => item.customer_code,
      getName: (item: any) => item.name,
      onclick: (item: any) => this.viewCustomerHistory(item),
    },
    { key: 'delivery_date', display: 'Delivery Date', format: 'dateFormat' },
    { key: 'status', display: 'Status' },
  ];
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;
  filter: any = {
    search_based_on: '',
    search: '',
    startDate: '',
    endDate: '',
    status: 'All',
    currentPage: 1,
    totalPage: 1
  };
    model: any = {
    status: 'Open',
    owner: { last_name: '', first_name: '' },
    items: [{
      id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
      discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
    }]
  };

  current_date: any;
  //private menuId = 38; // The ID for this menu
  public userPermissions: any = {};
  public buttonConfig: any = {};
  //title: string;
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private mService: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private userAccessService: UserAccessService,
    private tabService: TabService,
    private loadingService: LoadingService,
    private masterService: MasterdataService,
    private iconButtonService: IconButtonService,
    private userService: UsersService,
    private exportChoiceService: ExportChoiceService,
    private bpViewHandoff: BpViewHandoffService,
  ) { }

  ngOnInit() {
    this.configureButtons();
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    //this.getAll();
    this.onFilterChanged(this.filter);
    this.masterService.getSdeliveryDataList().subscribe(dataList => {
      // this.dataList = dataList;
    this.onFilterChanged(this.filter);

    });
  }


  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    //this.title = this.userPermissions.title;
    // Configure the Add New button
    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew(),

      };
    }
    // Configure row actions like Edit and Delete
    const loggedInUser = this.userService.getEmpDetails();
    if (this.userPermissions?.is_edit && loggedInUser?.id === 1) {
      this.rowBtnConfig.push(
        {
          name: 'Edit',
          class: 'btn-primary',
          onclick: (item: any) => this.editItem(item)
        })
    }
    if (this.userPermissions?.is_view) {
      this.rowBtnConfig.push(
        {
          name: 'View',
          class: 'btn-primary',
          onclick: (item: any) => this.viewItem(item),
        })
      this.rowBtnConfig.push({
        name: 'Download',
        class: 'btn-primary',
        onclick: (item: any) => this.downloadItem(item),
      })
    }
  }


  getAll() {
    this.loadingService.show();
    this.apiService.get('salesdelivery')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide();
        },
        error => {
          console.error(error);
          this.loadingService.hide();
        }
      );
  }
  addNew() {
    // this.router.navigateByUrl('sales/delivery/add');
    this.tabService.changeMenuType("Add " + this.title, AdddeliveryComponent, 'sales/delivery/add', 0, this.menuId)

  }
  editItem(item: any) {
    //this.router.navigateByUrl('sales/delivery/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AdddeliveryComponent, 'sales/delivery/edit/' + item.id, item.id, this.menuId)

  }

  viewItem(item: any) {
    this.modalService.viewDocument('Sales Delivery', item.id);
  }
  downloadItem(item: any) {
    this.exportChoiceService.showChoice(item, 'sales_delivery', this.tableHeaders, 'Sales Delivery');
  }
  onFilterChanged(filters: any): void {
     this.filter = { ...filters };
    this.loadingService.show();
    this.apiService.post('salesdelivery/search', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide();
        },
        error => {
          console.error(error);
          this.loadingService.hide();
        }
      );
  }


  viewCustomerHistory(item: any): void {
    if (!item.customer_id) return;

    this.bpViewHandoff.set({
      bp_id: item.customer_id,
      openTab: 'history'
    });

    this.tabService.changeMenuType(
      'Edit Business Partner',
      AddpartnerComponent,
      'masters/businesspartner/edit',
      item.customer_id,
      18
    );
  }

}

