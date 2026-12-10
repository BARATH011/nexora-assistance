import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { ViewjournalComponent } from './viewjournal/viewjournal.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddjournalComponent } from './addjournal/addjournal.component';



@Component({
  selector: 'app-journal-entry',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './journal-entry.component.html',
  styleUrls: ['./journal-entry.component.scss']
})

export class JournalEntryComponent {

  buttonConfig = {
    name: 'Add New',
    onclickevent: () => this.addNew()
  };
  rowBtnConfig = [
    // {
    //   name: 'Edit',
    //   class: 'btn-primary',
    //   onclick: (item: any) => this.editItem(item)
    // },
    {
      name: 'View',
      class: 'btn-info',
      onclick: (item: any) => this.viewItem(item)
    },

    // {
    //   name: 'Delete',
    //   class: 'btn-danger',
    //   onclick: (item: any) => this.deleteItem(item)
    // }
  ];
  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'journal_no', display: 'Journal No' },
    { key: 'remarks', display: 'Name' },
    { key: 'document_date', display: 'Document Date', format: 'dateFormat' },
    { key: 'due_date', display: 'Due Date', format: 'dateFormat' },
  ];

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
  //private menuId = 30; // The ID for this menu
  public userPermissions: any = {};

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
   @Input('title') title!: string;
    @Input('menuId') menuId!: number;
  //title: any;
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
  ) { }

  async ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    //this.title = this.userPermissions.title;
    //this.getAll();
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    //this.getAll();
    await this.onFilterChanged(this.filter);
  }


  getAll() {
    this.apiService.get('journalentry')
      .subscribe(
        data => {
          //  console.log(data.message);
          this.dataList = data.data;
          // console.log('this.dataList:'+JSON.stringify(this.dataList));
        });
  }
  addNew() {
    //this.router.navigateByUrl('finance/journal-entry/add');
    this.tabService.changeMenuType("Add " + this.title, AddjournalComponent, 'finance/journal-entry/add', 0, this.menuId)
  }
  editItem(item: any) {
    //this.router.navigateByUrl('finance/journal-entry/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddjournalComponent, 'finance/journal-entry/edit/' + item.id, item.id, this.menuId)
  }
  viewItem(item: any) {
    const modalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'xl'
    };
    const modalRef = this.mService.open(ViewjournalComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = item.id;
  }

  cancelItem(item: any) {

  }
  deleteItem(item: any): void {
    let item_id = item.id;
    this.apiService.get('journalentry/delete/' + item_id)
      .subscribe(
        data => {
          this.toastr.success(data.message, 'Success');
          // Optionally handle successful deletion here
          console.log('Purchase enquiry successfully deleted:', data);
          this.dataList = data.data;
          // Remove the item from the array
          // this.dataList.splice(index, 1);
          // Ensure change detection picks up the change
          this.dataList = [...this.dataList];
        },
        error => {
          // Handle error scenario
          console.error('Error deleting item:', error);
        }
      );
  }

  onFilterChanged(filters: any): void {

    this.apiService.post('journalentry/search', filters)
      .subscribe(
        data => {
          //  console.log(data.message);
          this.dataList = data.data;

        });

  }

}

