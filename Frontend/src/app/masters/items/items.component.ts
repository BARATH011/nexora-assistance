import { ChangeDetectorRef, Component, Input, NgZone, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { AdditemComponent } from './additem/additem.component';
import { ToastrService } from 'ngx-toastr';
import { TreeNode } from 'src/app/_interface/tree-node';
import { TreeNodeComponent } from 'src/app/tree-node/tree-node.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { BatchesSetupComponent } from './batches-setup/batches-setup.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { UsersService } from 'src/app/_services/users.service';
import { format } from 'date-fns';
import * as XLSX from 'xlsx';
import { FileUploadModalComponent } from '../businesspartner/file-upload-modal/file-upload-modal.component';
import { Subject } from 'rxjs';
import { takeUntil, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { DattaConfig } from 'src/app/app-config';

@Component({
  selector: 'app-items',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './items.component.html',
  styleUrl: './items.component.scss',
})
export class ItemsComponent implements OnInit, OnDestroy {
  // newly added
  private destroy$ = new Subject<void>();
  private searchSubject = new Subject<string>();

  suggestions: any[] = [];
  showDropdown = false;
  highlightedIndex: number = -1;
  private suggestionSubject = new Subject<string>();
  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;

  rowBtnConfig = [
    // {
    //   name: 'Batch Setup',
    //   class: 'btn-primary',
    //   onclick: (item: any) => this.batchItem(item)
    // }
  ];
  // tableHeaders = ['ID', 'Item_no', 'Description', "Item Group", "Status"];
  // tableDataMap = ['id', 'item_no', 'name', "item_group_id", "is_active"];
  tableHeaders = [
    // {key:'id', display:'#'},
  ];
  tableData = [];
  baseHeaders = [
    { key: 'item_no', display: 'Item No' },
    { key: 'name', display: 'Description' },
    { key: 'itemgroups.name', display: 'Item Group' },
    { key: 'uomgroup.name', display: 'UOM Group' },
    // { key: 'cost_center_code', display: 'Cost Center Code' },
    // { key: 'cost_center_name', display: 'Cost Center Name' },
    { key: 'unit_price', display: 'Unit Price', format: 'numberFormat' },
    {
      key: 'is_active',
      display: 'Status',
      condition: (item) => (item.is_active === 1 ? 'Active' : 'Inactive'),
    },
  ];

  public userPermissions: any = {};
  public buttonConfig: any = {};
  public iconButtonConfig: any[] = [];
  public buttonsList: any[] = [];
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  enable_product_image: any = 0;
  options = { excel: false, title: '', buttonAlign: 'left', search: true };
  tableOptions: any;
  allItemsCache: { item_no: string; name: string }[] = [];
  exactMatchOnly: boolean = false;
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
    private tabService: TabService,
    private loadingService: LoadingService,
    private userService: UsersService,
    private ngbModal: NgbModal,
  ) {
    this.enable_product_image = this.userService.getEnableProductImage();
  }

ngOnInit() {
  this.tableHeaders =
    this.enable_product_image == 1
      ? [
          { key: 'product_image_url', display: 'Item Image', format: 'image' },
          ...this.baseHeaders,
        ]
      : this.baseHeaders;
  // this.tableHeaders = this.baseHeaders;

  this.configureButtons();

    this.options = {
      excel: false,
      title: this.title,
      buttonAlign: 'left',
      search: true,
    };

  this.tableOptions = {
    ...this.options,
    search: false,
    pagination: false,
  };

  this.pageNumber = 1;
  this.searchText = '';

  // initial api call
  this.getAll();
  this.loadItemsCache();

  // this.loadItemsCache();
  setTimeout(() => this.loadItemsCache(), 3000);

  // reload current page after update
  this.masterService.reloadItems$.pipe(takeUntil(this.destroy$)).subscribe(() => {
  // this.masterService.reloadItems$.subscribe(() => {
    // this.searchText = '';
    // this.pageNumber = 1;
    this.suggestions = [];
    this.showDropdown = false;
    this.highlightedIndex = -1;
    this.getAll();
    this.loadItemsCache();        // refress dropdown cache
  });

  this.searchSubject.pipe(
  debounceTime(400),
  distinctUntilChanged(),
  takeUntil(this.destroy$)
).subscribe(() => {
  this.pageNumber = 1;
  this.getAll();
});
  
  this.suggestionSubject.pipe(
  debounceTime(600),
  distinctUntilChanged(),
  takeUntil(this.destroy$)
).subscribe((text) => {
  if (text.trim().length >= 1) {
    this.fetchSuggestions(text);
  } else {
    this.suggestions = [];
    this.showDropdown = false;
    // when field is cleared, reload full list
    this.pageNumber = 1;
    this.getAll();
  }
});
}
  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(
      this.menuId,
    );
    // this.title = this.userPermissions.title;
    this.title = this.userPermissions.title || this.title || 'Items / Material';
    // Configure the Add New button
    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew(),
      };
    }

    // Configure header action buttons: Download Template & Upload Excel
    this.buttonsList = [
      {
        name: 'Download Template',
        icon: 'fas fa-download',
        class: 'btn-outline-primary',
        onclickevent: () => this.downloadTemplate(),
      },
      {
        name: 'Upload Excel',
        icon: 'fas fa-file-excel',
        class: 'btn-outline-primary',
        onclickevent: () => this.uploadExcel(),
      },
    ];
    this.iconButtonConfig = [];
    // Configure row actions like Edit and Delete
    if (this.userPermissions?.is_edit) {
      this.rowBtnConfig = [
        {
          name: 'Edit',
          class: 'btn-primary',
          onclick: (item: any) => this.editItem(item),
        },
        // delete: {
        //   name: 'Delete',
        //   onclickevent: (row) => this.deleteRow(row),
        //   visible: this.userPermissions?.canDelete || false
        // }
      ];
    }
  }

  pageNumber = 1;
  pageSize = 50;
  searchText = '';
  totalRecords = 0;
  totalPages = 0;

  onSearch() {
    this.exactMatchOnly = false;
    this.searchSubject.next(this.searchText);
  }
  

  onSearchInput() {
    this.exactMatchOnly = false;
    this.suggestionSubject.next(this.searchText);
  }

onBlur() {
  setTimeout(() => {
    this.showDropdown = false;
     this.highlightedIndex = -1;
  }, 200);
}

  loadItemsCache() {
  // Fetch all items with only needed fields for dropdown — no images, lightweight
  this.apiService.get('items/search-list').subscribe({
    next: (data) => {
      this.allItemsCache = data || [];
    },
    error: () => {
      this.allItemsCache = [];
    }
  });
}
  
fetchSuggestions(text: string) {
  const search = text.trim().toLowerCase();
  if (search.length < 1) {
    this.suggestions = [];
    this.showDropdown = false;
    return;
  }
  // Filter from in-memory cache — instant, no API
  this.suggestions = this.allItemsCache
    .filter((item: any) =>
      item.item_no?.toLowerCase().includes(search) ||
      item.name?.toLowerCase().includes(search)
    )
    .sort((a: any, b: any) => {
      // Rank exact/prefix matches on item_no first, so the most relevant
      // hits surface even when there are many matches
      const aNo = a.item_no?.toLowerCase() || '';
      const bNo = b.item_no?.toLowerCase() || '';
      const aStarts = aNo.startsWith(search) ? 0 : 1;
      const bStarts = bNo.startsWith(search) ? 0 : 1;
      if (aStarts !== bStarts) return aStarts - bStarts;
      return aNo.localeCompare(bNo);
    })
    .slice(0, 15); // slightly higher cap, still fast since it's in-memory
  this.showDropdown = this.suggestions.length > 0;
}

// selectSuggestion(item: any) {
//   this.searchText = item.item_no;
//   this.showDropdown = false;
//   this.suggestions = [];
//   this.pageNumber = 1;
//   this.getAll();
  // }
  
  selectSuggestion(item: any) {
  this.searchText = item.item_no;  // set the search text
  this.showDropdown = false;
  this.suggestions = [];
  this.highlightedIndex = -1;
  this.pageNumber = 1;
  this.exactMatchOnly = true;
  this.getAll();  // ← call getAll() with the searchText already set
}
  nextPage() {
    if (this.pageNumber < this.totalPages) {
      this.pageNumber++;
      this.getAll();
    }
  }
  previousPage() {
    if (this.pageNumber > 1) {
      this.pageNumber--;
      this.getAll();
    }
  }
  firstPage() {
    this.pageNumber = 1;
    this.getAll();
  }
  lastPage() {
    this.pageNumber = this.totalPages;
    this.getAll();
  }

  addNew() {
    //this.router.navigateByUrl('masters/items/add');
    console.log("items menuId", this.menuId)
    this.tabService.changeMenuType(
      'Add ' + this.title,
      AdditemComponent,
      'masters/items/add',
      0,
      this.menuId,
    );
  }
  editItem(item: any) {
    //this.router.navigateByUrl('masters/items/edit/' + item.id);
    this.tabService.changeMenuType(
      'Edit ' + this.title,
      AdditemComponent,
      'masters/items/edit/' + item.id,
      item.id,
      this.menuId,
    );
  }

  batchItem(item: any) {
    this.modalRef = this.modalService.showStaticModal(
      'xl',
      'Edit Item',
      BatchesSetupComponent,
    );
    this.modalRef.componentInstance.itemId = item;
  }

  uploadExcel() {
    console.log('Opening file upload modal');

    const modalRef = this.ngbModal.open(FileUploadModalComponent, {
      size: 'lg',
      backdrop: 'static',
      keyboard: false,
    });

    modalRef.componentInstance.uploadType = 'excel';
    modalRef.componentInstance.parentType = 'items';
    modalRef.componentInstance.parentId = 0;

    modalRef.result.then(
      (result) => {
        console.log('Modal closed with result:', result);
        if (result) {
          this.toastr.success('Excel file uploaded successfully', 'Success');
          // Refresh the data list after successful upload
          this.getAll();
          this.loadItemsCache();
        }
      },
      (reason) => {
        console.log('Modal dismissed:', reason);
      },
    );
  }

getAll() {
  this.loading = true;
  this.loadingService.show();

  const url =
    `items?pageNumber=${this.pageNumber}` +
    `&pageSize=${this.pageSize}` +
    `&search=${this.searchText}`;

  this.apiService.get(url).subscribe({
    next: (data) => {
      let mapped = data.data.map((item: any) => ({
        ...item,
        product_image_url: this.getFullImageUrl(item.product_image_url || item.product_image)
      }));

      // ✅ If user picked an exact suggestion, narrow down to that one item_no
      if (this.exactMatchOnly) {
        mapped = mapped.filter(
          (item: any) => item.item_no?.toLowerCase() === this.searchText.toLowerCase()
        );
      }

      this.dataList = mapped;
      console.log('Image URLs:', this.dataList.map((i:any) => i.product_image_url));

      this.totalRecords = this.exactMatchOnly ? mapped.length : data.totalRecords;
      this.totalPages = Math.ceil(this.totalRecords / this.pageSize);
    },
    error: (error) => {
      console.error('Error fetching items:', error);
    },
    complete: () => {
      this.loadingService.hide();
      this.loading = false;
    },
  });
}

// Add this helper method to build the full image URL
getFullImageUrl(imagePath: string): string {
  if (!imagePath) return 'assets/images/noimage.png';
  
  if (imagePath.startsWith('http')) return imagePath;
  
  // Convert backslashes to forward slashes
  let cleanPath = imagePath.replace(/\\/g, '/');
  
  // ✅ Encode only the filename (last part) to handle spaces
  const parts = cleanPath.split('/');
  parts[parts.length - 1] = encodeURIComponent(parts[parts.length - 1]);
  const encodedPath = parts.join('/');

  return DattaConfig.fileUrl + encodedPath;
}

  downloadTemplate() {
    try {
      const headers: string[] = [
        'Item No',
        'Description',
        'Item Group',
        'Sub Group 1',
        'Sub Group 2',
        'Sub Group 3',
        'UoM Group',
        'HSN Code',
        'Brand & Manufacturer',
        'Preferred Vendor',
        'Installation Required',
        'Manage Item by',
        'Supplier Model',
        'Price List',
        'Purchasing UoM Name',
        'Sales UoM Name',
      ];

      const sampleData: any[][] = [];

      const worksheetData: any[][] = [headers, ...sampleData];

      const ws: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet(worksheetData);

      ws['!cols'] = [
        { wch: 18 }, // Item No
        { wch: 35 }, // Description
        { wch: 25 }, // Item Group
        { wch: 20 }, // Sub Group 1
        { wch: 20 }, // Sub Group 2
        { wch: 20 }, // Sub Group 3
        { wch: 15 }, // UoM Group
        { wch: 15 }, // HSN Code
        { wch: 25 }, // Brand & Manufacturer
        { wch: 30 }, // Preferred Vendor
        { wch: 22 }, // Installation Required
        { wch: 18 }, // Manage Item by
        { wch: 20 }, // Supplier Model
        { wch: 18 }, // Price List
        { wch: 22 }, // Purchasing UoM Name
        { wch: 20 }, // Sales UoM Name
      ];

      const headerRowIndex = 0;
      const headerCellCount = headers.length;

      const boldStyle = {
        font: {
          bold: true,
          sz: 12,
          name: 'Calibri',
        },
        fill: {
          fgColor: { rgb: 'E9ECEF' },
        },
        alignment: {
          horizontal: 'center',
          vertical: 'center',
        },
        border: {
          top: { style: 'thin', color: { rgb: 'D3D3D3' } },
          bottom: { style: 'thin', color: { rgb: 'D3D3D3' } },
          left: { style: 'thin', color: { rgb: 'D3D3D3' } },
          right: { style: 'thin', color: { rgb: 'D3D3D3' } },
        },
      };

      for (let col = 0; col < headerCellCount; col++) {
        const cellAddress = XLSX.utils.encode_cell({
          r: headerRowIndex,
          c: col,
        });
        if (!ws[cellAddress]) {
          ws[cellAddress] = { t: 's', v: headers[col] };
        }
        ws[cellAddress].s = boldStyle;
      }

      const dataRowStyle = {
        alignment: {
          vertical: 'center',
        },
        border: {
          top: { style: 'thin', color: { rgb: 'D3D3D3' } },
          bottom: { style: 'thin', color: { rgb: 'D3D3D3' } },
          left: { style: 'thin', color: { rgb: 'D3D3D3' } },
          right: { style: 'thin', color: { rgb: 'D3D3D3' } },
        },
      };

      // Apply basic styling to data rows
      for (let row = 1; row <= sampleData.length; row++) {
        for (let col = 0; col < headerCellCount; col++) {
          const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
          if (ws[cellAddress]) {
            ws[cellAddress].s = dataRowStyle;
          }
        }
      }

      // Create workbook and add worksheet
      const wb: XLSX.WorkBook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Items_Import_Template');

      // Generate filename with timestamp
      const fileName = `items_import_template_${format(new Date(), 'yyyyMMdd_HHmmss')}.xlsx`;
      XLSX.writeFile(wb, fileName);

      this.toastr.success('Template downloaded successfully', 'Success');
    } catch (error) {
      console.error('Error downloading template:', error);
      this.toastr.error('Failed to download template', 'Error');
    }
  }
onSearchKeydown(event: KeyboardEvent): void {
  if (!this.showDropdown || this.suggestions.length === 0) {
    return;
  }

  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault();
      this.highlightedIndex = Math.min(
        this.highlightedIndex + 1,
        this.suggestions.length - 1
      );
      this.scrollSuggestionIntoView(this.highlightedIndex);
      break;

    case 'ArrowUp':
      event.preventDefault();
      this.highlightedIndex = Math.max(this.highlightedIndex - 1, 0);
      this.scrollSuggestionIntoView(this.highlightedIndex);
      break;

    case 'Enter':
      event.preventDefault();
      if (this.highlightedIndex >= 0 && this.suggestions[this.highlightedIndex]) {
        this.selectSuggestion(this.suggestions[this.highlightedIndex]);
        this.highlightedIndex = -1;
      }
      break;

    case 'Escape':
      this.showDropdown = false;
      this.suggestions = [];
      this.highlightedIndex = -1;
      break;
  }
}

private scrollSuggestionIntoView(index: number): void {
  setTimeout(() => {
    const el = document.getElementById('suggestion-item-' + index);
    if (el) {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, 0);
}

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
