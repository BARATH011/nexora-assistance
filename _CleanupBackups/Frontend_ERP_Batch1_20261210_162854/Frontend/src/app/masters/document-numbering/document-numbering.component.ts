import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { AddDocnumberComponent } from './add-docnumber/add-docnumber.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';


@Component({
  selector: 'app-document-numbering',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './document-numbering.component.html',
  styleUrl: './document-numbering.component.scss'
})
export class DocumentNumberingComponent {
  rowBtnConfig = [
  ];

  tableHeaders = [
    { key: 'document_name', display: 'Document' },
    { key: 'partner_type', display: 'Type' },
    { key: 'default_series', display: 'Default Series' },
    { key: 'prefix', display: 'Prefix' },
    { key: 'first_no', display: 'First No.' },
    { key: 'next_no', display: 'Next No.' },
    { key: 'suffix', display: 'Suffix' },
    //{key:'last_no', display:'Last No.'},
    { key: 'sample_format', display: 'Sample Format' },
    //{key:'is_active', display:'Change Menu Names', condition: (item) => item.is_active === 1 ? 'Active' : 'Inactive'},
  ];

  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;
  //private menuId = 24; // The ID for this menu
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
    private loadingService: LoadingService
  ) { }

  ngOnInit() {
    this.configureButtons();
    this.loadingService.show();
    this.getAll();
    this.masterService.getDocNumDataList().subscribe(dataList => {
      this.dataList = dataList;
      this.loadingService.hide();
    });
  }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    // console.log(this.userPermissions);
    // Configure the Add New button
    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew(),

      };
    }

    // Configure row actions like Edit and Delete
    if (this.userPermissions?.is_edit) {
      this.rowBtnConfig = [
        // {
        //   name: 'Edit',
        //   class: 'btn-primary',
        //   onclick: (item: any) => this.editItem(item),
        // },
        // delete: {
        //   name: 'Delete',
        //   onclickevent: (row) => this.deleteRow(row),
        //   visible: this.userPermissions?.canDelete || false
        // }
      ];
    }

  }

  getAll() {
    this.loading = true;
    this.loadingService.show();
    this.apiService.get('documentnumbering').subscribe({
      next: (data) => {
        this.dataList = data.data;
      },
      error: (error) => {
        console.error('Error fetching document numbering:', error);
      },
      complete: () => {
        this.loadingService.hide();
      }
    });

  }
  addNew() {
    this.modalRef = this.modalService.showStaticModal('md', 'Add Item', AddDocnumberComponent);

  }
  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('md', 'Edit Item', AddDocnumberComponent);
    this.modalRef.componentInstance.itemId = item.id;
    this.modalRef.componentInstance.title = "Series - " + item.document_name + " - Setup";
  }


}
