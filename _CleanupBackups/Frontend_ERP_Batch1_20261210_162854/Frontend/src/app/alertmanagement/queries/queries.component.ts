import { ChangeDetectorRef, Component, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';

import { MasterdataService } from 'src/app/_services/masterdata.service';


@Component({
  selector: 'app-queries',
  // standalone: true,
  // imports: [],
  templateUrl: './queries.component.html',
  styleUrl: './queries.component.scss'
})
export class QueriesComponent {
  
    
    
      buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew()
      };
      rowBtnConfig = [
        {
          name: 'Edit',
          class: 'btn-primary',
          onclick: (item: any) => this.editItem(item)
        },
        
      ];
      tableHeaders = [
        // {key:'id', display:'#' },
        { key: 'name', display: 'Name' },
        { key: 'priority', display: 'Priority' },
        { key: 'frequency', display: 'Frequency' },
        { key: 'is_active', display: 'Status', condition: (item) => item.is_active == 1 ? 'Active' : 'Inactive' },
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
      current_date: any;
    
      constructor(
        private route: ActivatedRoute,
        private router: Router,
        private mService: NgbModal,
        private modalService: ModalService,
        private apiService: ApiService,
        private cdr: ChangeDetectorRef,
        private zone: NgZone,
        private toastr: ToastrService,
        private masterService: MasterdataService,
      ) { }
    
      ngOnInit() {
        let startDate = this.apiService.getStartOfMonth();
        let endDate = this.apiService.getCurrentDate();
        this.filter.startDate = startDate;
        this.filter.endDate = endDate;
        //this.getAll();
        this.masterService.getDataList().subscribe(dataList => {
          this.dataList = dataList;
          this.onFilterChanged(this.filter);
        });
    
        this.onFilterChanged(this.filter);
      }
    
    
      getAll() {
        this.apiService.get('alertsetup/getAllQueries')
          .subscribe(
            data => {
              //  console.log(data.message);
              this.dataList = data.data;
              // console.log('this.dataList:'+JSON.stringify(this.dataList));
            });
      }
      addNew() {
        //this.router.navigateByUrl('approval/stages/add');
        this.modalRef = this.modalService.showStaticModal('lg', 'Add Item', 'AddsetupComponent');
    
      }
      editItem(item: any) {
        //this.router.navigateByUrl('approval/stages/edit/'+item.id);
        this.modalRef = this.modalService.showStaticModal('lg', 'Edit Item', 'AddsetupComponent');
        this.modalRef.componentInstance.itemId = item;
    
      }
      viewItem(item: any) {
        const modalOptions = {
          // backdrop: 'static',
          keyboard: false,
          size: 'lg'
        };
        const modalRef = this.mService.open('ViewIncomingComponent', modalOptions);
        modalRef.componentInstance.modalRef = modalRef;
        modalRef.componentInstance.receipt_id = item.id;
      }
    
      cancelItem(item: any) {
    
      }
      deleteItem(item: any): void {
        let item_id = item.id;
        this.apiService.get('alertsetup/delete/' + item_id)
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
    
        this.apiService.post('alertsetup/search', filters)
          .subscribe(
            data => {
              //  console.log(data.message);
              this.dataList = data.data;
    
            });
    
      }
    
    
    }
    