import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { AddEnquiryProductCodeComponent } from './add-enquiry-product-code/add-enquiry-product-code.component';

@Component({
  selector: 'app-enquiry-product-code',
  templateUrl: './enquiry-product-code.component.html',
  styleUrl: './enquiry-product-code.component.scss',
})
export class EnquiryProductCodeComponent {
  rowBtnConfig: any[] = [];

  tableHeaders = [
    { key: 'enquiry_product_code', display: 'Enquiry Product Code' },
    { key: 'enquiry_product_name', display: 'Enquiry Product Name' },
    {
      key: 'is_active',
      display: 'Status',
      condition: (item: any) => (item.is_active == 1 ? 'Active' : 'Inactive'),
    },
  ];

  loading = false;
  dataList: any = [];
  modalRef: any;

  public userPermissions: any = {};
  public buttonConfig: any = {};


  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title: string = 'Enquiry Product Code';
  @Input('menuId') menuId!: number;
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
    private userAccessService: UserAccessService,
    private loadingService: LoadingService,
  ) { }

  ngOnInit() {
    this.configureButtons();
    this.getAll();

    this.masterService.getEnquiryProductCodeDataList().subscribe((dataList) => {
      this.dataList = dataList;
    });
  }

  configureButtons() {
    this.buttonConfig = {
      name: 'Add New',
      onclickevent: () => this.addNew(),
    };

    this.rowBtnConfig = [
      {
        name: 'Edit',
        class: 'btn-primary',
        onclick: (item: any) => this.editItem(item),
      },
    ];
  }

  getAll() {
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('enquiry-product-code').subscribe(
      (data: any) => {
        this.dataList = data.data;
        this.loading = false;
        this.loadingService.hide();
      },
      (error) => {
        this.loading = false;
        this.loadingService.hide();
        console.error('Error fetching enquiry product code:', error);
      },
    );
  }

  addNew() {
    this.modalRef = this.modalService.showStaticModal(
      'md',
      'Add Enquiry Product Code',
      AddEnquiryProductCodeComponent,
    );
  }

  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal(
      'md',
      'Edit Enquiry Product Code',
      AddEnquiryProductCodeComponent,
    );
    this.modalRef.componentInstance.itemId = item;
  }
}
