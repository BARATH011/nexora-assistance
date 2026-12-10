import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { AddCityComponent } from './add-city/add-city.component';

@Component({
  selector: 'app-city',
  templateUrl: './city.component.html',
  styleUrl: './city.component.scss',
})
export class CityComponent {
  rowBtnConfig: any[] = [];

  tableHeaders = [
    { key: 'country_name', display: 'Country' },
    { key: 'state_name', display: 'State' },
    { key: 'city_name', display: 'City' },
    {
      key: 'is_active',
      display: 'Status',
      condition: (item: any) => (item.is_active == 1 ? 'Active' : 'Inactive'),
    },
  ];

  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;

  public userPermissions: any = {};
  public buttonConfig: any = {};

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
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
  ) {}

  ngOnInit() {
    this.configureButtons();
    this.getAll();
    this.masterService.getCityDataList().subscribe((dataList) => {
      this.dataList = dataList;
    });
  }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(
      this.menuId,
    );

    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew(),
      };
    }

    if (this.userPermissions?.is_edit) {
      this.rowBtnConfig = [
        {
          name: 'Edit',
          class: 'btn-primary',
          onclick: (item: any) => this.editItem(item),
        },
      ];
    }
  }

  getAll() {
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('city').subscribe(
      (data: any) => {
        this.dataList = data.data;
        this.loading = false;
        this.loadingService.hide();
      },
      (error) => {
        this.loading = false;
        this.loadingService.hide();
        console.error('Error fetching cities:', error);
      },
    );
  }

  addNew() {
    this.modalRef = this.modalService.showStaticModal(
      'md',
      'Add City',
      AddCityComponent,
    );
  }

  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal(
      'md',
      'Edit City',
      AddCityComponent,
    );
    this.modalRef.componentInstance.itemId = item;
  }
}