import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-download-pdf-files',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './download-pdf-files.component.html',
  styleUrl: './download-pdf-files.component.scss'
})
export class DownloadPdfFilesComponent {
  // tableHeaders = [
  //   { key: 'order_no', display: 'PO Number' },
  //   // { key: 'name', display: 'Supplier' },
  //   { key: 'order_date', display: 'Date', format: 'dateFormat' },
  //   // { key: 'totalAmount', display: 'Amount' },
  //   { key: 'status', display: 'Status' },
  //   // { key: 'fileName', display: 'File Name' }
  // ];
    purchaseOrderHeaders = [
    { key: 'order_no', display: 'PO Number' },
    { key: 'order_date', display: 'Date', format: 'dateFormat' },
    { key: 'status', display: 'Status' },
  ];

   purchaseQuotationHeaders = [
    { key: 'quotation_no', display: 'Quotation No' },
    { key: 'name', display: 'Vendor' },
    { key: 'quotation_date', display: 'Date', format: 'dateFormat' },
    { key: 'status', display: 'Status' },
    { key: 'total', display: 'Total Amount' },
  ];

  
  purchaseCompareQuoteHeaders = [
    { key: 'comparequote_no', display: 'Compare Quote No' },
    { key: 'enquiry_no', display: 'Enquiry No' },
    { key: 'compare_date', display: 'Date', format: 'dateFormat' },
    { key: 'status', display: 'Status' },
    { key: 'preferedBy_name', display: 'Preferred By' },
  ];


  // tableHeadersSimple = [
  //   { key: 'order_no', display: 'PO Number' },
  //   // { key: 'fileName', display: 'File Name' }
  // ];
   purchaseOrderHeadersSimple = [
    { key: 'order_no', display: 'PO Number' },
  ];

   purchaseQuotationHeadersSimple = [
    { key: 'quotation_no', display: 'Quotation No' },
  ];

   purchaseCompareQuoteHeadersSimple = [
    { key: 'comparequote_no', display: 'Compare Quote No' },
  ];
  // currentHeaders = this.tableHeadersSimple;  
   currentHeaders: any[] = [];

  buttonConfig = [
    {
      name: 'Download',
      class: 'btn-primary',
      onclick: () => this.downloadFile()
    }
  ];

  loading = false;
  title: any = "Download PDF Files";
  returnUrl: string | undefined;
  btnName = "Download Selected";
 selectedItems: { id: number; [key: string]: any }[] = [];

  model: any = {};
  @Input() searchCriteria: any;
  @Output() selectedFiles: EventEmitter<any> = new EventEmitter<any>();
  @Input() method: any = "multipleSelect";
  @Input() type: any = "detailed";
   @Input() documentType: string = 'purchase_orders'; 

  // selectedItems: number[] = [];
  fileList: any = [];
  modalRef: any;
  search: any;
  filteredFiles: any[];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    public activeModal: NgbActiveModal
  ) {
    this.filteredFiles = [];
  }

  ngOnInit() {
    if (this.method == "Single") {
      this.btnName = "Download Single"
    }
    else if (this.method == "multipleSelect") {
      this.btnName = "Download Selected"
    }

     if (this.documentType === 'purchase_quotations') {
      this.currentHeaders = this.type === "detailed" 
        ? this.purchaseQuotationHeaders 
        : this.purchaseQuotationHeadersSimple;
    } else if (this.documentType === 'purchase_comparequote') {
      this.currentHeaders = this.type === "detailed" 
        ? this.purchaseCompareQuoteHeaders 
        : this.purchaseCompareQuoteHeadersSimple;
    }  else {
      this.currentHeaders = this.type === "detailed" 
        ? this.purchaseOrderHeaders 
        : this.purchaseOrderHeadersSimple;
    }

    this.searchFiles();
  }


// handleSelectedItems(selectedItems: any[]): void {
//   if (selectedItems.length > 15) {
//     this.toastr.warning('Maximum 15 files can be selected at once.', 'Selection Limit');
//     this.selectedItems = selectedItems.slice(0, 15);
//   } else {
//     this.selectedItems = selectedItems;
//   }
//   console.log('Selected Items:', this.selectedItems);
// }



handleSelectedItems(selectedItems: any[]): void {
  if (selectedItems.length > 20) {
    this.toastr.warning('Maximum 15 files can be selected at once.', 'Selection Limit');
   
    return;
  }
  this.selectedItems = selectedItems;
  console.log('Selected Items:', this.selectedItems);
}


  filterFiles() {
    this.filteredFiles = this.fileList.filter(file =>
      file.poNumber.toLowerCase().includes(this.search.toLowerCase()) ||
      file.supplierName.toLowerCase().includes(this.search.toLowerCase()) ||
      file.fileName.toLowerCase().includes(this.search.toLowerCase())
    );
  }

  onSubmitForm() {
    if (this.method == "Single") {

    }
    else if (this.method == "multipleSelect") {
      this.downloadFile();
    }
  }


  // downloadFile() {
  //   console.log('Selected files in PDF component:', [...this.selectedItems]);

  //    if (this.selectedItems.length === 0) {
  //   this.toastr.warning('Please select at least one file to download.');
  //   return;
  // }

  // this.loading = true;

  // const selectedIds = this.selectedItems.map(item => item.id);
  
  // console.log('Sending these IDs to backend:', selectedIds);

  // // this.apiService.post('common/generatePOPdfFiles', { poIds: selectedIds })
  // //   .subscribe(
  // //     (response) => {
  // //       this.loading = false;
  // //       console.log('PDF generation response:', response);
  // //       this.activeModal.close();
  // //       this.toastr.success('PDF generation initiated successfully');
  // //     },
  // //     (error) => {
  // //       this.loading = false;
  // //       this.toastr.error('Failed to generate PDF files');
  // //       console.error('Error generating PDF:', error);
  // //     }
  // //   );

  // this.apiService.post('common/generatePOPdfFiles', { poIds: selectedIds }, { responseType: 'blob' })
  // .subscribe(
  //   (response: Blob) => {
  //     this.loading = false;
   
  //     const url = window.URL.createObjectURL(response);
  //     const a = document.createElement('a');
  //     a.href = url;
  //     a.download = `purchase_orders_${new Date().getTime()}.zip`;
  //     document.body.appendChild(a);
  //     a.click();
  //     window.URL.revokeObjectURL(url);
  //     a.remove();
      
  //     this.activeModal.close();
  //     this.toastr.success('PDF files downloaded successfully');
  //   },
  //   (error) => {
  //     this.loading = false;
  //     this.toastr.error('Failed to generate PDF files');
  //     console.error('Error generating PDF:', error);
  //   }
  // );

  //   this.activeModal.close();
  // }

/////////PURCHASE ORDER ZIP////////////
// downloadFile() {
//   if (this.selectedItems.length === 0) {
//     this.toastr.warning('Please select at least one file.');
//     return;
//   }

  
//   const selectedIds = this.selectedItems.slice(0, 10).map(item => item.id);
  
//   this.loading = true;
//   this.apiService.post('common/generatePOPdfFiles', { poIds: selectedIds }, { responseType: 'blob' })
//     .subscribe(
//       (response: Blob) => {
//         this.loading = false;
//         const url = window.URL.createObjectURL(response);
//         const a = document.createElement('a');
//         a.href = url;
//         a.download = `purchase_orders_${new Date().getTime()}.zip`;
//         document.body.appendChild(a);
//         a.click();
//         window.URL.revokeObjectURL(url);
//         this.activeModal.close();
//         this.toastr.success('Download started');
//       },
//       (error) => {
//         this.loading = false;
//         this.toastr.error('Failed to generate files');
//       }
//     );
// }

// searchFiles() {
//   this.loading = true;
  
//   const payload = {
//     search_based_on: this.searchCriteria?.search_based_on || "",
//     search: this.searchCriteria?.search || "",
//     startDate: this.searchCriteria?.startDate || "1970-01-01", 
//     endDate: this.searchCriteria?.endDate || "2100-12-31",     
//     status: this.searchCriteria?.status || "All",
//     currentPage: this.searchCriteria?.currentPage || 1,
//     totalPage: this.searchCriteria?.totalPage || 1
//   };

//   console.log('Sending payload:', payload);

//   this.apiService.get('purchaseorder')
//     .subscribe(
//       (response) => {

//         this.fileList = response.data || [];
//         this.filteredFiles = this.fileList;
//         this.loading = false;
//         console.log('File list received:', this.fileList);
//       },
//       (error) => {
//         this.loading = false;
//         this.toastr.error('Error fetching files', 'Error');
//         console.error('API Error:', error);
//       }
//     );
// }


////////DOCUMENT TYPE BASED////////

  searchFiles() {
  this.loading = true;
  
  const payload = {
    search_based_on: this.searchCriteria?.search_based_on || "",
    search: this.searchCriteria?.search || "",
    startDate: this.searchCriteria?.startDate || "1970-01-01", 
    endDate: this.searchCriteria?.endDate || "2100-12-31",     
    status: this.searchCriteria?.status || "All",
    currentPage: this.searchCriteria?.currentPage || 1,
    totalPage: this.searchCriteria?.totalPage || 1
  };

  const apiEndpoint = this.documentType === 'purchase_quotations' 
      ? 'purchasequotation' 
      : this.documentType === 'purchase_comparequote'
      ? 'purchasecomparequote'
      : 'purchaseorder';

  this.apiService.get(apiEndpoint)
    .subscribe(
      (response) => {
    
        this.fileList = (response.data || []).map((item: any) => {
          if (this.documentType === 'purchase_quotations') {
            return {
              id: item.id,
              quotation_no: item.quotation_no,
              name: item.name,
              quotation_date: item.quotation_date,
              status: item.status,
              total: item.total,
         
            };
          } else if (this.documentType === 'purchase_comparequote') {
              return {
               id: item.id,
                comparequote_no: item.comparequote_no,
                enquiry_no: item.enquiry_no,
                compare_date: item.compare_date,
                status: item.status,
                preferedBy_name: item.preferedBy?.name || 'N/A',
              };
            }  else {
       
            return {
              id: item.id,
              order_no: item.order_no,
              order_date: item.order_date,
              status: item.status,
              
            };
          }
        });
        
        this.filteredFiles = this.fileList;
        this.loading = false;
      },
      (error) => {
        this.loading = false;
        this.toastr.error('Error fetching files', 'Error');
      }
    );
}

  downloadFile() {
    if (this.selectedItems.length === 0) {
      this.toastr.warning('Please select at least one file.');
      return;
    }

    const selectedIds = this.selectedItems.slice(0, 20).map(item => item.id);
    
    this.loading = true;
    
 
   const apiEndpoint = this.documentType === 'purchase_quotations' 
      ? 'common/generatePQPdfFiles' 
      : this.documentType === 'purchase_comparequote'
      ? 'common/generateCQPdfFiles' 
      : 'common/generatePOPdfFiles';

    this.apiService.post(apiEndpoint, { ids: selectedIds }, { responseType: 'blob' })
      .subscribe(
        (response: Blob) => {
          this.loading = false;
          const url = window.URL.createObjectURL(response);
          const a = document.createElement('a');
          a.href = url;
          
        
            const filePrefix = this.documentType === 'purchase_quotations' 
            ? 'purchase_quotations' 
            : this.documentType === 'purchase_comparequote'
            ? 'compare_quotes'
            : 'purchase_orders';
            
          a.download = `${filePrefix}_${new Date().getTime()}.zip`;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          this.activeModal.close();
          this.toastr.success('Download started');
        },
        (error) => {
          this.loading = false;
          this.toastr.error('Failed to generate files');
        }
      );
  }

  closeModal() {
    this.activeModal.close();
  }
}