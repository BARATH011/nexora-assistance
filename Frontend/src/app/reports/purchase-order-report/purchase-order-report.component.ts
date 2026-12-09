import { ChangeDetectorRef, Component, NgZone, OnInit, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { LoadingService } from 'src/app/_services/loading.service';

@Component({
  selector: 'app-purchase-order-report',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './purchase-order-report.component.html',
  styleUrl: './purchase-order-report.component.scss'
})
 
export class PurchaseOrderReportComponent implements OnInit {

 
  buttonConfig =      {
    name: 'Add New',
    onclickevent: () => this.addNew()
  };
  rowBtnConfig = [
    {
      name: 'Edit',
      class: 'btn-primary',
      onclick: (item: any) => this.editItem(item)
    },
    // {
    //   name: 'Delete',
    //   class: 'btn-danger',
    //   onclick: (item: any) => this.deleteItem(item)
    // }
  ];
  tableHeaders = [ 
    // {key:'id', display:'#' },
    {key:'order_no', display:'Order No'},
    {key:'name', display:'Name' },
    {key:'order_date', display:'Order Date', format:'dateFormat'},
    {key:'status', display:'Status'},
  ];
       loading = false;
        returnUrl: string | undefined;
        dataList: any = [];
        modalRef: any;
        filter:any ={
          search_based_on:'',
          search: '',
          startDate: '',
          endDate: '',
          status: 'All',
          currentPage:1,
          totalPage:1
        };
        current_date: any;
@Input() state: any;
      @Input('itemId') itemId!: number;
      @Input('tabId') tabId!: number;
      @Input('tabFlg') tabFlg!: number;
        constructor(
          private route: ActivatedRoute,
          private router: Router,
          private mService: NgbModal,
          private modalService : ModalService,
          private apiService : ApiService,
          private cdr: ChangeDetectorRef,
          private zone: NgZone,
          private toastr: ToastrService,
          private loadingService: LoadingService 
           ) { }
          
        ngOnInit() {
          let startDate = this.apiService.getStartOfMonth();
          let endDate = this.apiService.getCurrentDate();
          this.filter.startDate = startDate;
          this.filter.endDate = endDate;
          //this.getAll();
          this.onFilterChanged(this.filter);
         
        }
        
      
        getAll()
      
        {
          // this.loadingService.show();
          this.apiService.get('purchaseorder').subscribe({
            next: (data) => {
              this.dataList = data.data;
            },
            error: (error) => {
              console.error('Error fetching purchase orders:', error);
            },
            complete: () => {
              // this.loadingService.hide(); 
            }
          });
        }
        addNew(){
          this.router.navigateByUrl('purchase/orders/add');
          //this.modalRef =  this.modalService.showStaticModal('lg','Add Item', AddorderComponent);
          // const modalOptions: NgbModalOptions = {
          //   backdrop: 'static',
          //   keyboard: false,
          //   size: 'xl',
          // };
        
          
          //   const modalRef = this.mService.open(AddorderComponent, modalOptions );
          // modalRef.componentInstance.modalRef = modalRef;
        }
        editItem(item: any){
          this.router.navigateByUrl('purchase/orders/edit/'+item.id);
          //this.router.navigate(['purchase/order/edit', { id: item.id }]);
          // const modalOptions = {
          //   // backdrop: 'static',
          //     keyboard: false,
          //     size:'lg'
          //   };
          //   const modalRef = this.mService.open(AddorderComponent, modalOptions );
          // modalRef.componentInstance.modalRef = modalRef;
          // modalRef.componentInstance.itemId = item; 
        }
      
       
  deleteItem(item: any): void {
    this.loadingService.show(); 
    let item_id = item.id;
    this.apiService.get('purchaseorder/delete/' + item_id).subscribe({
      next: (data) => {
        this.toastr.success(data.message, 'Success');
        console.log('Purchase order successfully deleted:', data);
        this.dataList = data.data;
        this.dataList = [...this.dataList];
      },
      error: (error) => {
        console.error('Error deleting item:', error);
      },
      complete: () => {
        this.loadingService.hide(); 
      }
    });
  }
         
  onFilterChanged(filters: any): void {
    this.loadingService.show();
    this.apiService.post('purchaseorder/search', filters).subscribe({
      next: (data) => {
        this.dataList = data.data;
      },
      error: (error) => {
        console.error('Error filtering purchase orders:', error);
      },
      complete: () => {
        this.loadingService.hide(); 
      }
    });
  }


      }
      