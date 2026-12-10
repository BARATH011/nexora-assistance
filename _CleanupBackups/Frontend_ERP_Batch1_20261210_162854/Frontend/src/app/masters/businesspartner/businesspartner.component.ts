// import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
// import { ActivatedRoute, Router } from '@angular/router';
// import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
// import { ApiService } from 'src/app/_services/api.service';
// import { ModalService } from 'src/app/_services/modal.service';
// import { SharedModule } from 'src/app/theme/shared/shared.module';
// import { AddpartnerComponent } from './addpartner/addpartner.component';
// import { ToastrService } from 'ngx-toastr';
// import { MasterdataService } from 'src/app/_services/masterdata.service';
// import { UserAccessService } from 'src/app/_services/user-access.service';
// import { TabService } from 'src/app/_services/tab.service';
// import { LoadingService } from 'src/app/_services/loading.service'; 


// @Component({
//   selector: 'app-businesspartner',
//   //standalone: true,
//  // imports: [SharedModule],
//   templateUrl: './businesspartner.component.html',
//   styleUrl: './businesspartner.component.scss'
// })
// export class BusinesspartnerComponent {

//   rowBtnConfig = [
//   ];
  
//   tableHeaders = [ 
//      {key:'code', display:'Code'},
//      {key:'name', display:'Name'},
//      {key:'address', display:'Address'},
//      {key:'mobile', display:'Mobile No'},
//      {key:'vat_no', display:'GST/URP'},
//     //  {key:'contact_person_name', display:'Contact Person'},
//     //  {key:'contact_no', display:'Contact Number'},
//      {key:'payment_term_name', display:'Payment Term'},
//     {key:'group_name', display:'Group'},
//     {key:'partner_type', display:'Partner Type'},
//     {key:'is_active', display:'Status', condition: (item) => (item.is_active == 1 ? 'Active' : (item.is_active == 2 ? 'Advanced' : 'Inactive'))},
//   ];
  

//   loading = false;
//   returnUrl: string | undefined;
//   dataList: any = [];
//   modalRef: any;
 
//   public userPermissions: any = {};
//   public buttonConfig: any = {};
//  @Input() state: any;
//   @Input('itemId') itemId!: number;
//   @Input('tabId') tabId!: number;
//   @Input('tabFlg') tabFlg!: number;
//   @Input('title') title!: string;
//   @Input('menuId') menuId!: number;

//   options: { excel: boolean; title: any; search:boolean; buttonAlign:'left' };
//   constructor(
//     private route: ActivatedRoute,
//     private router: Router,
//     private modal: NgbModal,
//     private modalService : ModalService,
//     private apiService : ApiService,
//     private cdr: ChangeDetectorRef,
//     private zone: NgZone,
//     private toastr: ToastrService,
//     private masterService: MasterdataService,
//     private userAccessService: UserAccessService,
//     private tabService: TabService,
//     private loadingService: LoadingService 
//      ) { }
    
//   ngOnInit() {
//     this.configureButtons();
//     this.options = { excel: true, title: this.title, search:true, buttonAlign:'left'};

//     this.getAll();
    
//     this.masterService.getBPDataList().subscribe(dataList => {
//       this.dataList = dataList;
//     });
//   }
  
  
//   configureButtons() {
//     this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
//     this.title = this.userPermissions.title;
//     // Configure the Add New button
//     if (this.userPermissions?.is_addnew) {
//       this.buttonConfig = {
//         name: 'Add New',
//         onclickevent: () => this.addNew(),

//       };
//     }
//   // Configure row actions like Edit and Delete
//     if (this.userPermissions?.is_edit) {
//       this.rowBtnConfig = [
//         {
//           name: 'Edit',
//           class: 'btn-primary',
//           onclick: (item: any) => this.editItem(item),
//         },
//         // delete: {
//         //   name: 'Delete',
//         //   onclickevent: (row) => this.deleteRow(row),
//         //   visible: this.userPermissions?.canDelete || false
//         // }
//       ];
//     }
//   }

//   getAll() {
//     this.loading = true;
//     this.loadingService.show();

//     this.apiService.get('businesspartner')
//         .subscribe(
//             data => {
//                 this.dataList = data.data;
//                 this.loading = false;
//                 this.loadingService.hide();
//             },
//             error => {
//                 this.loading = false;
//                 this.loadingService.hide();
//                 console.error('Error fetching business partners:', error);
//             }
//         );
// }
//   addNew(){
//     //this.router.navigateByUrl('masters/businesspartner/add');
//     this.tabService.changeMenuType("Add "+this.title, AddpartnerComponent, 'masters/businesspartner/add', 0 , this.menuId);
//   }
//   editItem(item: any){
//     //this.router.navigateByUrl('masters/businesspartner/edit/' + item.id);
//    this.tabService.changeMenuType("Edit "+this.title, AddpartnerComponent, 'masters/businesspartner/edit/'+item.id, item.id, this.menuId);
//   }

//   saveItem(model: any) {
//     this.loading = true;
//     this.loadingService.show();

//     this.zone.run(() => {
//         this.apiService.post('businesspartner/add', model)
//         .subscribe(
//             data => {
//                 this.loading = false;
//                 this.loadingService.hide();

//                 if (data.status === "success") {
//                     this.toastr.success(data.message, 'Success');
//                     this.dataList = data.data;
//                     this.cdr.detectChanges();
//                     this.modalService.close();
//                 } else {
//                     this.toastr.error(data.message, 'Error');
//                 }
//             }
//         );
//     });
// }

// updateItem(model: any) {
//     this.loading = true;
//     this.loadingService.show();

//     let itemId = model.id;
//     this.apiService.post('businesspartner/update/' + itemId, model)
//     .subscribe(
//         data => {
//             this.loading = false;
//             this.loadingService.hide();

//             if (data.status === "success") {
//                 this.toastr.success(data.message, 'Success');
//                 this.cdr.detectChanges();
//                 this.modalService.close();
//             } else {
//                 this.toastr.error(data.message, 'Error');
//             }
//         }
//     );
// }
// }


import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { AddpartnerComponent } from './addpartner/addpartner.component';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { LoadingService } from 'src/app/_services/loading.service';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import { FileUploadModalComponent } from './file-upload-modal/file-upload-modal.component';

@Component({
  selector: 'app-businesspartner',
  templateUrl: './businesspartner.component.html',
  styleUrl: './businesspartner.component.scss'
})
export class BusinesspartnerComponent {

  rowBtnConfig = [
  ];
  
  tableHeaders = [ 
     {key:'code', display:'Code'},
     {key:'name', display:'Name'},
     {key:'address', display:'Address'},
     {key:'mobile', display:'Mobile No'},
     {key:'branch_name', display:'Branch'},
     {key:'sales_employee_name', display:'Sales Employee'},
     {key:'vat_no', display:'GST/URP'},
     {key:'payment_term_name', display:'Payment Term'},
     {key:'group_name', display:'Group'},
     {key:'partner_type', display:'Partner Type'},
     {key:'is_active', display:'Status', condition: (item) => (item.is_active == 1 ? 'Active' : (item.is_active == 2 ? 'Advanced' : 'Inactive'))},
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

  options: { excel: boolean; title: any; search:boolean; buttonAlign:'left' };
  
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    private modalService : ModalService,
    private apiService : ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private userAccessService: UserAccessService,
    private tabService: TabService,
    private loadingService: LoadingService,
    private ngbModal: NgbModal
  ) { }
    
  ngOnInit() {
    this.configureButtons();
    this.options = { excel: true, title: this.title, search:true, buttonAlign:'left'};

    this.getAll();
    
    this.masterService.getBPDataList().subscribe(dataList => {
      this.dataList = dataList;
    });
  }
  
  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title;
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

    this.apiService.get('businesspartner?list=1')
        .subscribe(
            data => {
                this.dataList = data.data;
                this.loading = false;
                this.loadingService.hide();
            },
            error => {
                this.loading = false;
                this.loadingService.hide();
                console.error('Error fetching business partners:', error);
            }
        );
  }
  
  addNew(){
    this.tabService.changeMenuType("Add "+this.title, AddpartnerComponent, 'masters/businesspartner/add', 0 , this.menuId);
  }
  
  editItem(item: any){
    this.tabService.changeMenuType("Edit "+this.title, AddpartnerComponent, 'masters/businesspartner/edit/'+item.id, item.id, this.menuId);
  }

  saveItem(model: any) {
    this.loading = true;
    this.loadingService.show();

    this.zone.run(() => {
        this.apiService.post('businesspartner/add', model)
        .subscribe(
            data => {
                this.loading = false;
                this.loadingService.hide();

                if (data.status === "success") {
                    this.toastr.success(data.message, 'Success');
                    this.dataList = data.data;
                    this.cdr.detectChanges();
                    this.modalService.close();
                } else {
                    this.toastr.error(data.message, 'Error');
                }
            }
        );
    });
  }

  updateItem(model: any) {
    this.loading = true;
    this.loadingService.show();

    let itemId = model.id;
    this.apiService.post('businesspartner/update/' + itemId, model)
    .subscribe(
        data => {
            this.loading = false;
            this.loadingService.hide();

            if (data.status === "success") {
                this.toastr.success(data.message, 'Success');
                this.cdr.detectChanges();
                this.modalService.close();
            } else {
                this.toastr.error(data.message, 'Error');
            }
        }
    );
  }

  addAttachment() {
    console.log('Opening file upload modal for Business Partner');

    const modalRef = this.ngbModal.open(FileUploadModalComponent, {
      size: 'lg',
      backdrop: 'static',
      keyboard: false
    });
    
    modalRef.componentInstance.uploadType = 'excel';
    modalRef.componentInstance.parentType = 'businesspartner';
    modalRef.componentInstance.parentId = 0;
    
    modalRef.result.then(
      (result) => {
        console.log('Modal closed with result:', result);
        if (result) {
          this.toastr.success('Excel file uploaded successfully', 'Success');
          // Refresh the data list after successful upload
          this.getAll();
        }
      },
      (reason) => {
        console.log('Modal dismissed:', reason);
      }
    );
  }
downloadTemplate() {
  try {
    // Define headers exactly as you specified
    const headers: string[] = [
      'Buyer',
      'Buyer Address',
      'Consignee Address',
      'Phone Number',
      'City',
      'State',
      'GSTIN/UIN',
      'Partner Type'
    ];

  
    const sampleData: any[][] = [
     
    ];


    const worksheetData: any[][] = [headers, ...sampleData];
    
    // Create worksheet
    const ws: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet(worksheetData);
    
    // Set column widths for better readability
    ws['!cols'] = [
      { wch: 25 }, // Buyer
      { wch: 50 }, // Buyer Address
      { wch: 50 }, // Consignee Address
      { wch: 20 }, // Phone Number
      { wch: 20 }, // City
      { wch: 20 }, // State
      { wch: 20 }  // GSTIN/UIN
    ];

    // Add some styling to headers (optional - makes headers bold)
    // This is a simple approach - you can add more styling if needed
    const headerRange = XLSX.utils.decode_range(ws['!ref'] || 'A1:G1');
    for (let C = headerRange.s.c; C <= headerRange.e.c; ++C) {
      const cellAddress = XLSX.utils.encode_cell({ r: 0, c: C });
      if (!ws[cellAddress]) continue;
      ws[cellAddress].s = {
        font: { bold: true, sz: 12 },
        fill: { fgColor: { rgb: "E9ECEF" } }
      };
    }

    // Create workbook
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Business_Partners_Template');

    // Download file
    const fileName = `business_partners_template_${format(new Date(), 'yyyyMMdd_HHmmss')}.xlsx`;
    XLSX.writeFile(wb, fileName);
    
    this.toastr.success('Template downloaded successfully', 'Success');
    
  } catch (error) {
    console.error('Error downloading template:', error);
    this.toastr.error('Failed to download template', 'Error');
  }
}
}
