import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { LoadingService } from 'src/app/_services/loading.service';
import { ToastrService } from 'ngx-toastr';

import { format } from 'date-fns';
import { DateFormatPipe } from 'src/app/_pipe/date-format.pipe';
import { TabService } from 'src/app/_services/tab.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { AddGlAccountDeterminationComponent } from './add-gl-account-determination/add-gl-account-determination.component';

@Component({
  selector: 'app-gl-account-determination',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './gl-account-determination.component.html',
  styleUrl: './gl-account-determination.component.scss'
})
export class GlAccountDeterminationComponent {
 @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;


  buttonConfig = {
    name: 'Add New',
    onclickevent: () => this.addNew()
  };
  rowBtnConfig = [
    {
      name: 'Edit',
      class: 'btn-primary',
      onclick: (item: any) => this.editItem(item)
    }
  ];

  tableHeaders = [
    // {key:'id', display:'#'},
    { key: 'year', display: 'List of Year' },
    // { key: 'type_name', display: 'Type Name' },
    // { key: 'account_type', display: 'Account Type' },
    // { key: 'account_no', display: 'Account Code' },
    //{ key: 'account_name', display: 'Document Date', format:'dateFormat' },
    // { key: 'account_name', display: 'Account Name' }
    //{ key: 'is_active', display: 'Status', condition: (item) => item.is_active === 1 ? 'Active' : 'Inactive' },
  ];
  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private loadingService: LoadingService, private tabService: TabService,
     private masterService: MasterdataService,
  ) { }

  ngOnInit() {
    this.getAll();
      this.masterService.getGlAccDeteDataList().subscribe(dataList => {
      this.dataList = dataList;
    });
  }


  getAll() {
    this.loadingService.show();
    this.apiService.get('glaccountdetermination_yearbased')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide();
          console.log('this.dataList:', JSON.stringify(this.dataList));
        },
        error => {
          this.loadingService.hide();
          console.error(error);
          this.toastr.error('Failed to fetch data.', 'Error');
        }
      );
  }
  // addNew() {
  //   this.modalRef = this.modalService.showStaticModal('xl', 'Add Item', AddroutingComponent);
  // }
  // editItem(item: any) {
  //   this.modalRef = this.modalService.showStaticModal('xl', 'Edit Item', AddroutingComponent);
  //   this.modalRef.componentInstance.itemId = item.id;
  // }

addNew() {
  // Reset the selected year for Add mode
  this.masterService.selectedYear = null; // or set default year like new Date().getFullYear()

  this.tabService.changeMenuType(
    "Add GL Account Determination",
    AddGlAccountDeterminationComponent,
    'master/gl-account-determination/add'
  );
}

editItem(item: any) {
  // Lock year for edit mode
  this.masterService.selectedYear = item.year;

  this.tabService.changeMenuType(
    "Edit GL Account Determination",
    AddGlAccountDeterminationComponent,
    'master/gl-account-determination/edit/' + item.id,
    item.id
  );
}



}
