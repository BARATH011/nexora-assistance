import { ChangeDetectorRef, Component, Input, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { PeriodIndicatorComponent } from '../../period-indicator/period-indicator.component';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import { FileUploadModalComponent } from '../../businesspartner/file-upload-modal/file-upload-modal.component';
import { FinditemComponent } from '../../items/finditem/finditem.component';
import { forkJoin } from 'rxjs';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';

@Component({
  selector: 'app-addpricelist',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './addpricelist.component.html',
  styleUrl: './addpricelist.component.scss'
})
export class AddpricelistComponent {

  model: any = {};
  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;
  @Input() title: any = "Price List - Setup";
  @Input() itemId: any = '';
  @Input() combinedMode: boolean = false;
  btnName: any = "Save";
  @ViewChild('f') ngForm: NgForm;
  editMode: boolean = false;
  
  // Form fields
  priceListName: string = '';
  effectiveDate: string = '';
  searchTerm: string = '';
  
  // Data
  price_list: any[] = [];
  allSystemItems: any[] = [];
  filteredItems: any[] = [];
  uploadedExcelData: any[] = [];
  originalItems: any[] = [];

  // Combined bulk-upload mode (MRP / SELLING PRICE / DEALER PRICE / APPROVAL PRICE in one screen)
  priceListRefs: { [key: string]: { id: number; name: string } } = {};
  private static readonly PRICE_TYPE_MAP: { [name: string]: string } = {
    'MRP': 'mrp',
    'SELLING PRICE': 'selling_price',
    'DEALER PRICE': 'dealer_price',
    'APPROVAL PRICE': 'approval_price'
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    public modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private toastr: ToastrService,
    private mService: NgbModal,
    private masterService: MasterdataService,
    private warehouseService: WarehouseService,
  ) { }

  ngOnInit() {
    // Set default effective date to today
    this.effectiveDate = format(new Date(), 'yyyy-MM-dd');

    if (this.combinedMode) {
      this.btnName = "Update";
      this.editMode = true;
      this.title = "Bulk Upload Prices";
      this.priceListName = "Bulk Upload Prices";
      this.loadCombinedData();
      return;
    }

    if (this.itemId == "" || this.itemId == null || this.itemId == 0) {
      this.btnName = "Save";
      this.editMode = false;
      this.title = "Add Price List";
      // Load all items from the system for Add mode
      this.loadAllItems();
    } else {
      this.btnName = "Update";
      this.editMode = true;
      this.title = "Edit Price List";
      this.loadPriceListData(this.itemId);
    }
    
    this.loadPriceLists();
  }

  searchItems() {
  if (!this.searchTerm || this.searchTerm.trim() === '') {
    this.filteredItems = [...this.originalItems];
    return;
  }
  
  const searchLower = this.searchTerm.toLowerCase().trim();
  this.filteredItems = this.originalItems.filter(item => {

    return (
      (item.item_no && item.item_no.toLowerCase().includes(searchLower)) ||
      (item.item_name && item.item_name.toLowerCase().includes(searchLower)) ||
      (item.make_name && item.make_name?.toLowerCase().includes(searchLower)) ||
        (item.brand_name && item.brand_name?.toLowerCase().includes(searchLower)) ||
      (item.supplier_name && item.supplier_name?.toLowerCase().includes(searchLower)) ||
      (item.item_group_name && item.item_group_name?.toLowerCase().includes(searchLower)) ||
      (item.type_name && item.type_name?.toLowerCase().includes(searchLower)) ||
      (item.specification && item.specification?.toLowerCase().includes(searchLower)) ||
      (item.hsn_code && item.hsn_code?.toLowerCase().includes(searchLower))
    );
  });
  
  this.cdr.detectChanges();
}

 loadAllItems() {
  this.loading = true;
  this.apiService.get('items').subscribe({
    next: (response: any) => {
      const items = response.data || [];
      this.allSystemItems = items;
      
      this.originalItems = items.map((item: any) => ({
        id: null,
        item_id: item.id,
        item_no: item.item_no,
        item_name: item.name,
        model_no: item.msdc || '',
        price: item.unit_price || 0,
        price_list_date: this.effectiveDate,
        is_updated_from_excel: false,
        // Add these fields for search
        make_name: item.make_name || '',
         item_group_id: item.item_group_id || null,
        item_group_name: item.itemgroups?.name || '',
         sub_group_1_id: item.sub_group_1_id || null,       
  sub_group_1_name: item.sub_group_1_name || '',     
  sub_group_2_id: item.sub_group_2_id || null,       
  sub_group_2_name: item.sub_group_2_name || '',     
  sub_group_3_id: item.sub_group_3_id || null,       
  sub_group_3_name: item.sub_group_3_name || '', 
   manufacturer_id: item.manufacturer_id || null,
        brand_name: item.brand_name || item.manufacturer_name || '',
        p_prefered_vendor_id: item.p_prefered_vendor_id || null,
        supplier_name: item.supplier_name || item.vendor_name || '',
        type_name: item.type_name || '',
        specification: item.specification || '',
        hsn_code: item.hsn_code || ''
      }));
      
      this.filteredItems = [...this.originalItems];
      this.model.items = [...this.originalItems];
      this.loading = false;
      this.cdr.detectChanges();
      
      this.toastr.success(`Loaded ${this.filteredItems.length} items`, 'Success');
    },
    error: (error) => {
      console.error('Error loading items:', error);
      this.toastr.error('Failed to load items', 'Error');
      this.loading = false;
    }
  });
}
  /**
   * Load price list data for edit mode
   */
  loadPriceListData(itemId: number) {
    this.loading = true;
    this.apiService.get('pricelist/' + itemId).subscribe({
      next: (data: any) => {
        this.model = data.data;
        
        // Set price list name
        if (this.model.name) {
          this.priceListName = this.model.name;
        }
        
        // Set effective date
        if (this.model.effective_date) {
          const date = new Date(this.model.effective_date);
          if (!isNaN(date.getTime())) {
            this.effectiveDate = format(date, 'yyyy-MM-dd');
          } else if (typeof this.model.effective_date === 'string') {
            this.effectiveDate = this.model.effective_date.split('T')[0];
          }
        }
        
        // Process items
        const processedItems = (this.model.items || []).map((item: any) => ({
          id: item.id,
          item_id: item.item_id,
          item_no: item.item_no,
          item_name: item.item_name,
          model_no: item.model_no || item.msdc || '',
          item_group_id: item.item_group_id || null,
  item_group_name: item.item_group_name || '',
    sub_group_1_id: item.sub_group_1_id || null,     
  sub_group_1_name: item.sub_group_1_name || '',   
  sub_group_2_id: item.sub_group_2_id || null,     
  sub_group_2_name: item.sub_group_2_name || '',   
  sub_group_3_id: item.sub_group_3_id || null,     
  sub_group_3_name: item.sub_group_3_name || '', 
   manufacturer_id: item.manufacturer_id || null,
          brand_name: item.brand_name || '',
          p_prefered_vendor_id: item.p_prefered_vendor_id || null,
          supplier_name: item.supplier_name || '',  
          price: item.price || 0,
          price_list_date: item.price_list_date || this.effectiveDate,
          is_updated_from_excel: false
        }));
        
        this.originalItems = [...processedItems];
        this.filteredItems = [...processedItems];
        this.model.items = [...processedItems];
        
        this.loading = false;
        this.cdr.detectChanges();
        
        this.toastr.success(`Loaded ${this.filteredItems.length} items`, 'Success');
      },
      error: (error) => {
        console.error('Error loading price list:', error);
        this.toastr.error('Failed to load price list', 'Error');
        this.loading = false;
      }
    });
  }

  /**
   * Load combined data: merges MRP / SELLING PRICE / DEALER PRICE / APPROVAL PRICE
   * into one row-per-item structure for bulk editing/upload.
   */
  loadCombinedData() {
    this.loading = true;
    this.apiService.get('pricelist').subscribe({
      next: (res: any) => {
        const lists = res.data || [];
        this.priceListRefs = {};

        const requests: { [key: string]: any } = {};
        lists.forEach((pl: any) => {
          const key = AddpricelistComponent.PRICE_TYPE_MAP[(pl.name || '').toString().toUpperCase().trim()];
          if (key) {
            this.priceListRefs[key] = { id: pl.id, name: pl.name };
            requests[key] = this.apiService.get('pricelist/' + pl.id);
          }
        });

        if (Object.keys(requests).length === 0) {
          this.toastr.warning('No matching price lists found (MRP, SELLING PRICE, DEALER PRICE, APPROVAL PRICE)', 'Warning');
          this.loading = false;
          return;
        }

        forkJoin(requests).subscribe({
          next: (results: any) => {
            this.buildCombinedItems(results);
            this.loading = false;
            this.cdr.detectChanges();
            this.toastr.success(`Loaded ${this.filteredItems.length} items`, 'Success');
          },
          error: (err) => {
            console.error('Error loading price lists:', err);
            this.toastr.error('Failed to load price lists', 'Error');
            this.loading = false;
          }
        });
      },
      error: (err) => {
        console.error('Error loading price list names:', err);
        this.toastr.error('Failed to load price lists', 'Error');
        this.loading = false;
      }
    });
  }

  private buildCombinedItems(results: { [key: string]: any }) {
    // All 4 lists contain the full item set, so any one works as the base row set
    const baseKey = Object.keys(results)[0];
    const baseItems = (results[baseKey]?.data?.items) || [];

    const rowsByItemId: { [key: string]: any } = {};
    baseItems.forEach((item: any) => {
      rowsByItemId[item.item_id] = {
        item_id: item.item_id,
        item_no: item.item_no,
        model_no: item.model_no || '',
        item_name: item.item_name,
        item_group_name: item.item_group_name || '',
        sub_group_1_name: item.sub_group_1_name || '',
        sub_group_2_name: item.sub_group_2_name || '',
        sub_group_3_name: item.sub_group_3_name || '',
        manufacturer_id: item.manufacturer_id || null,
        brand_name: item.brand_name || '',
        p_prefered_vendor_id: item.p_prefered_vendor_id || null,
        supplier_name: item.supplier_name || '',
        mrp: 0, mrp_row_id: null,
        selling_price: 0, selling_price_row_id: null,
        dealer_price: 0, dealer_price_row_id: null,
        approval_price: 0, approval_price_row_id: null,
        is_updated_from_excel: false
      };
    });

    Object.keys(results).forEach((key) => {
      const items = (results[key]?.data?.items) || [];
      items.forEach((item: any) => {
        const row = rowsByItemId[item.item_id];
        if (!row) return;
        row[key] = item.price || 0;
        row[key + '_row_id'] = item.id || null;
      });
    });

    this.originalItems = Object.values(rowsByItemId);
    this.filteredItems = [...this.originalItems];
  }

  /**
   * Load price lists dropdown
   */
  loadPriceLists() {
    this.warehouseService.getLocationList().subscribe({
      next: (dataList) => {
        this.price_list = dataList;
      },
      error: (error) => {
        console.error('Error loading price lists:', error);
      }
    });
  }

  /**
   * Filter items by Item No only
   */
  filterByItemNo() {
    if (!this.searchTerm || this.searchTerm.trim() === '') {
      this.filteredItems = [...this.originalItems];
      return;
    }
    
    const searchLower = this.searchTerm.toLowerCase().trim();
    this.filteredItems = this.originalItems.filter(item => 
      item.item_no && item.item_no.toLowerCase().includes(searchLower)
    );
    
    if (this.filteredItems.length === 0 && this.searchTerm) {
      this.toastr.info(`No items found with Item No containing "${this.searchTerm}"`, 'No Results');
    }
  }

  /**
   * Reset filter
   */
  resetFilter() {
    this.searchTerm = '';
    this.filteredItems = [...this.originalItems];
    this.cdr.detectChanges();
    this.toastr.info('Filter has been reset', 'Reset');
  }

  /**
   * Update price when user changes it
   */
  onPriceChange(event: any, index: number) {
    const newPrice = parseFloat(event.target.value);
    if (isNaN(newPrice)) return;
    
    // Update filtered item
    this.filteredItems[index].price = newPrice;
    
    // Find and update actual model item
    const actualIndex = this.model.items.findIndex((item: any) => 
        item.item_id === this.filteredItems[index].item_id
    );
    
    if (actualIndex !== -1) {
        this.model.items[actualIndex].price = newPrice;
        this.model.items[actualIndex].is_updated_from_excel = true;
    }
    
    this.cdr.detectChanges();
  }

  /**
   * Update a single combined price field (mrp / selling_price / dealer_price / approval_price)
   */
  onPriceFieldChange(event: any, index: number, field: string) {
    const newPrice = parseFloat(event.target.value);
    if (isNaN(newPrice)) return;

    this.filteredItems[index][field] = newPrice;
    const actualIndex = this.originalItems.findIndex((item: any) => item.item_id === this.filteredItems[index].item_id);
    if (actualIndex !== -1) {
      this.originalItems[actualIndex][field] = newPrice;
      this.originalItems[actualIndex].is_updated_from_excel = true;
    }
    this.cdr.detectChanges();
  }

  /**
   * Update price list date when user changes it
   */
  onPriceListDateChange(event: any, index: number) {
    const newDate = event.target.value;
    
    // Update filtered item
    this.filteredItems[index].price_list_date = newDate;
    
    // Find and update actual model item
    const actualIndex = this.model.items.findIndex((item: any) => 
        item.item_id === this.filteredItems[index].item_id
    );
    
    if (actualIndex !== -1) {
        this.model.items[actualIndex].price_list_date = newDate;
    }
    
    this.cdr.detectChanges();
  }

  /**
   * Update effective date for all items
   */
  onEffectiveDateChange() {
    if (!this.effectiveDate) return;
    
    // Update all items in the model
    if (this.model.items && this.model.items.length > 0) {
      this.model.items = this.model.items.map((item: any) => ({
        ...item,
        price_list_date: this.effectiveDate
      }));
    }
    
    // Update filtered items
    if (this.filteredItems && this.filteredItems.length > 0) {
      this.filteredItems = this.filteredItems.map((item: any) => ({
        ...item,
        price_list_date: this.effectiveDate
      }));
      
      // Also update original items
      this.originalItems = this.originalItems.map((item: any) => ({
        ...item,
        price_list_date: this.effectiveDate
      }));
    }
    
    this.toastr.info(`Price list date updated for all items to: ${this.effectiveDate}`, 'Date Updated');
    this.cdr.detectChanges();
  }

  /**
   * Upload Price List Excel File
   */
  uploadPriceList() {
    const modalRef = this.mService.open(FileUploadModalComponent, {
      size: 'lg',
      backdrop: 'static',
      keyboard: false
    });

    modalRef.componentInstance.uploadType = 'pricelist';
    modalRef.componentInstance.parentType = 'pricelist';
    modalRef.componentInstance.parentId = this.combinedMode ? 0 : (this.model.id || 0);

    modalRef.result.then(
      async (result) => {
        if (result && result.excelData) {
          this.uploadedExcelData = result.excelData;
          if (this.combinedMode) {
            this.processCombinedExcelData(result.excelData);
          } else {
            await this.processPriceListExcel(result.excelData);
          }
        }
      },
      (reason) => {
        console.log('Modal dismissed:', reason);
      }
    );
  }

  /**
   * Parse combined Excel: ITEM NO, MRP, SELLING PRICE, DEALER PRICE, APPROVAL PRICE
   */
  processCombinedExcelData(excelData: any[]) {
    if (!excelData || excelData.length === 0) {
      this.toastr.warning('No data found in Excel file', 'Warning');
      return;
    }

    console.log('Raw excelData[0] keys:', excelData[0] ? Object.keys(excelData[0]) : excelData[0]);
    console.log('Raw excelData[0]:', excelData[0]);

    // Normalize each row's keys (trim + uppercase + collapse spaces) so header
    // formatting differences (extra spaces, case, underscores) don't break matching
    const normalizeKey = (k: string) => k.toString().trim().toUpperCase().replace(/[_\s]+/g, ' ');
    const normalizeRow = (row: any) => {
      const out: any = {};
      Object.keys(row || {}).forEach(k => {
        out[normalizeKey(k)] = row[k];
      });
      return out;
    };

    const getVal = (row: any, ...aliases: string[]): any => {
      for (const alias of aliases) {
        const key = normalizeKey(alias);
        if (row[key] !== undefined && row[key] !== null && row[key] !== '') return row[key];
      }
      return undefined;
    };

    const excelMap = new Map<string, any>();
    for (const rawRow of excelData) {
      const row = normalizeRow(rawRow);
      const itemNoRaw = getVal(row, 'ITEM NO', 'ITEM_NO', 'ITEMNO');
      const itemNo = (itemNoRaw || '').toString().toUpperCase().trim();
      if (!itemNo) continue;

      excelMap.set(itemNo, {
        mrp: parseFloat(getVal(row, 'MRP')),
        selling_price: parseFloat(getVal(row, 'SELLING PRICE', 'SELLINGPRICE')),
        dealer_price: parseFloat(getVal(row, 'DEALER PRICE', 'DEALERPRICE')),
        approval_price: parseFloat(getVal(row, 'APPROVAL PRICE', 'APPROVALPRICE'))
      });
    }

    console.log('Parsed excelMap size:', excelMap.size, 'sample:', excelMap.size ? [...excelMap.entries()][0] : null);
    console.log('Sample originalItems item_no values:', this.originalItems.slice(0, 5).map(i => i.item_no));

    let updatedCount = 0;
    this.originalItems = this.originalItems.map((item: any) => {
      const itemNo = (item.item_no || '').toString().toUpperCase().trim();
      const excelRow = excelMap.get(itemNo);
      if (!excelRow) return item;

      updatedCount++;
      const updated = { ...item, is_updated_from_excel: true };
      ['mrp', 'selling_price', 'dealer_price', 'approval_price'].forEach((field) => {
        if (!isNaN(excelRow[field])) {
          updated[field] = excelRow[field];
        }
      });
      return updated;
    });

    this.filteredItems = [...this.originalItems];

    if (updatedCount > 0) {
      this.toastr.success(`Updated ${updatedCount} items from Excel. Click Update to save.`, 'Excel Processed');
    } else {
      this.toastr.warning('No items matched. Check that ITEM NO matches system Item No.', 'No Matches Found');
    }

    this.cdr.detectChanges();
  }

/**
 * Process uploaded price list Excel data (only ITEM NO and PRICE)
 */
/**
 * Process uploaded price list Excel data (only ITEM NO and PRICE)
 * Matches items by item_no from the system
 */
async processPriceListExcel(excelData: any[]) {
  if (!excelData || excelData.length === 0) {
    this.toastr.warning('No data found in Excel file', 'Warning');
    return;
  }
  
  this.loading = true;
  
  try {
    // Create a map of Excel data for quick lookup by Item No
    const excelDataMap = new Map();
    let validRows = 0;
    console.log("excelData:",excelData)
    for (const row of excelData) {
      // Try different possible column names for Item No
      const itemNo = row['ITEM NO'] || row['Item No'] || row['ITEM_NO'] || row['ItemNo'] || row['item_no'] || '';
      const price = parseFloat(row['PRICE'] || row['Price'] || row['price'] || 0);
      
      if (itemNo && !isNaN(price) && price > 0) {
        excelDataMap.set(itemNo.toUpperCase().trim(), {
          itemNo: itemNo.toUpperCase().trim(),
          price: price
        });
        validRows++;
      }
    }
    
    if (validRows === 0) {
      this.toastr.warning('No valid data found in Excel. Please ensure columns are "ITEM NO" and "PRICE"', 'No Valid Data');
      this.loading = false;
      return;
    }
    
    // Get all system items to match by item_no
    const allSystemItems = this.originalItems;
    
    // Process each item in the price list
    const updatedItems = [...(this.model.items || [])];
    let updatedCount = 0;
    let notFoundItems: string[] = [];
    
    for (let i = 0; i < updatedItems.length; i++) {
      const item = updatedItems[i];
      const itemNo = item.item_no?.toUpperCase().trim();
      
      // Try to find matching Excel data by Item No
      if (itemNo && excelDataMap.has(itemNo)) {
        const matchedExcelData = excelDataMap.get(itemNo);
        updatedCount++;
        
        updatedItems[i] = {
          ...item,
          price: matchedExcelData.price,
          price_list_date: this.effectiveDate, // Use effective date from form
          is_updated_from_excel: true
        };
        
        console.log(`✅ Updated item: ${item.item_no} - New Price: ${matchedExcelData.price}`);
      } else if (itemNo) {
        // Track items not found in Excel
        notFoundItems.push(item.item_no);
        updatedItems[i] = {
          ...item,
          price_list_date: this.effectiveDate,
          is_updated_from_excel: false
        };
      }
    }
    
    this.model.items = updatedItems;
    this.originalItems = [...updatedItems];
    this.filteredItems = [...updatedItems];
    
    // Show summary message
    if (updatedCount > 0) {
      let message = `✅ Successfully updated ${updatedCount} items from Excel.`;
      if (notFoundItems.length > 0 && notFoundItems.length <= 5) {
        message += ` Items not found in Excel: ${notFoundItems.join(', ')}`;
      } else if (notFoundItems.length > 5) {
        message += ` ${notFoundItems.length} items were not found in the Excel file.`;
      }
      message += ` All items have price list date: ${this.effectiveDate}. Click Save to save to database.`;
      
      this.toastr.success(message, 'Excel Processed');
    } else {
      this.toastr.warning(
        'No items were matched. Please check that the Item No in your Excel file matches exactly with system Item No.\n\nExample format:\nITEM NO | PRICE\nPPE00001 | 130\nPPE00002 | 150', 
        'No Matches Found'
      );
    }
    
    // Force change detection
    this.cdr.detectChanges();
    
  } catch (error: any) {
    console.error('Error processing price list Excel:', error);
    this.toastr.error(error.message || 'Error processing Excel file', 'Error');
  } finally {
    this.loading = false;
  }
}
/**
 * Download Price List Template with only ITEM NO and PRICE columns
 */
  downloadTemplate() {
    try {
      // IMPORTANT: row 1 must contain ONLY these headers - no title, no merged cell, nothing above it
      const headers = this.combinedMode
        ? ['ITEM NO', 'MRP', 'SELLING PRICE', 'DEALER PRICE', 'APPROVAL PRICE']
        : ['ITEM NO', 'PRICE'];

      const worksheetData: any[][] = [headers];

      const ws: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet(worksheetData);

      ws['!cols'] = this.combinedMode
        ? [{ wch: 25 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }]
        : [
          { wch: 25 }, // ITEM NO
          { wch: 15 }  // PRICE
        ];

      ws['!rows'] = [
        { hpt: 25 } // Row height for header
      ];

      const wb: XLSX.WorkBook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, this.combinedMode ? 'Combined_Price_List_Template' : 'Price_List_Template');

      // Include the price list name in the file name (invalid file-name characters removed, spaces -> underscores)
      const safeListName = (this.priceListName || '')
        .toString()
        .trim()
        .replace(/[\\/:*?"<>|]/g, '')
        .replace(/\s+/g, '_');

      const fileName = this.combinedMode
        ? `combined_price_list_template_${format(new Date(), 'yyyyMMdd_HHmmss')}.xlsx`
        : `${safeListName ? safeListName + '_' : ''}price_list_template_${format(new Date(), 'yyyyMMdd_HHmmss')}.xlsx`;
      XLSX.writeFile(wb, fileName);

      this.toastr.success('Template downloaded successfully. Fill in your data starting from row 2.', 'Success');

    } catch (error) {
      console.error('Error downloading template:', error);
      this.toastr.error('Failed to download template', 'Error');
    }
  }

/**
 * Download filtered items as Excel
 */
// downloadFilteredExcel() {
//   try {
//     if (!this.filteredItems || this.filteredItems.length === 0) {
//       this.toastr.warning('No data to export', 'Warning');
//       return;
//     }
    
//     // Define the headers - only ITEM NO, ITEM NAME, PRICE
//     const headers = ['ITEM NO', 'ITEM NAME', 'PRICE'];
    
//     // Prepare the data rows
//     const worksheetData: any[][] = [headers];
    
//     this.filteredItems.forEach((item: any) => {
//       const row = [
//         item.item_no || '',
//         item.item_name || '',
//         item.price || 0
//       ];
//       worksheetData.push(row);
//     });
    
//     // Create worksheet
//     const ws: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet(worksheetData);
    
//     // Set column widths
//     ws['!cols'] = [
//       { wch: 20 }, // ITEM NO
//       { wch: 35 }, // ITEM NAME
//       { wch: 15 }  // PRICE
//     ];
    
//     // Create workbook
//     const wb: XLSX.WorkBook = XLSX.utils.book_new();
//     XLSX.utils.book_append_sheet(wb, ws, 'Price_List');
    
//     const fileName = `price_list_${this.priceListName || 'export'}_${format(new Date(), 'yyyyMMdd_HHmmss')}.xlsx`;
    
//     // Download the file
//     XLSX.writeFile(wb, fileName);
    
//     this.toastr.success(`Exported ${this.filteredItems.length} items successfully`, 'Export Complete');
    
//   } catch (error) {
//     console.error('Error downloading filtered Excel:', error);
//     this.toastr.error('Failed to download Excel file', 'Error');
//   }
// }
  downloadFilteredExcel() {
    try {
      if (!this.filteredItems || this.filteredItems.length === 0) {
        this.toastr.warning('No data to export', 'Warning');
        return;
      }

      const workbook = new ExcelJS.Workbook();

      if (this.combinedMode) {
        const headers = ['ITEM NO', 'MODEL NO', 'ITEM NAME', 'ITEM GROUP', 'BRAND', 'SUPPLIER', 'MRP', 'SELLING PRICE', 'DEALER PRICE', 'APPROVAL PRICE'];
        const worksheet = workbook.addWorksheet('Combined_Price_List');
        const lastCol = headers.length;

        worksheet.mergeCells(1, 1, 1, lastCol);
        const titleCell = worksheet.getCell('A1');
        titleCell.value = 'Combined Price List';
        titleCell.font = { bold: true, size: 16, name: 'Calibri' };
        titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
        worksheet.getRow(1).height = 24;

        const headerRow = worksheet.addRow(headers);
        headerRow.eachCell((cell) => {
          cell.font = { bold: true };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFA7E3EB' } };
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
          cell.border = {
            top: { style: 'thin' }, left: { style: 'thin' },
            bottom: { style: 'thin' }, right: { style: 'thin' }
          };
        });

        this.filteredItems.forEach((item: any) => {
          const row = worksheet.addRow([
            item.item_no || '',
            item.model_no || '',
            item.item_name || '',
            item.item_group_name || '',
            item.brand_name || '',
            item.supplier_name || '',
            item.mrp || 0,
            item.selling_price || 0,
            item.dealer_price || 0,
            item.approval_price || 0
          ]);
          row.eachCell((cell) => {
            cell.border = {
              top: { style: 'thin' }, left: { style: 'thin' },
              bottom: { style: 'thin' }, right: { style: 'thin' }
            };
          });
        });

        const widths = [20, 18, 35, 25, 20, 25, 15, 15, 15, 15];
        widths.forEach((w, i) => worksheet.getColumn(i + 1).width = w);

        workbook.xlsx.writeBuffer().then((buffer) => {
          const fileName = `combined_price_list_${format(new Date(), 'yyyyMMdd_HHmmss')}.xlsx`;
          FileSaver.saveAs(new Blob([buffer]), fileName);
          this.toastr.success(`Exported ${this.filteredItems.length} items successfully`, 'Export Complete');
        });
        return;
      }

      // Non-combined mode
      const headers = [
        'ITEM NO', 'MODEL NO', 'ITEM NAME', 'ITEM GROUP',
        'SUB GROUP 1', 'SUB GROUP 2', 'SUB GROUP 3', 'BRAND', 'SUPPLIER', 'PRICE'
      ];
      const worksheet = workbook.addWorksheet('Price_List');
      const lastCol = headers.length;

      worksheet.mergeCells(1, 1, 1, lastCol);
      const titleCell = worksheet.getCell('A1');
      titleCell.value = `Price List${this.priceListName ? ' - ' + this.priceListName : ''}`;
      titleCell.font = { bold: true, size: 16, name: 'Calibri' };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
      worksheet.getRow(1).height = 24;

      const headerRow = worksheet.addRow(headers);
      headerRow.eachCell((cell) => {
        cell.font = { bold: true };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFA7E3EB' } };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        cell.border = {
          top: { style: 'thin' }, left: { style: 'thin' },
          bottom: { style: 'thin' }, right: { style: 'thin' }
        };
      });

      this.filteredItems.forEach((item: any) => {
        const row = worksheet.addRow([
          item.item_no || '',
          item.model_no || '',
          item.item_name || '',
          item.item_group_name || '',
          item.sub_group_1_name || '',
          item.sub_group_2_name || '',
          item.sub_group_3_name || '',
          item.brand_name || '',
          item.supplier_name || '',
          item.price || 0
        ]);
        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin' }, left: { style: 'thin' },
            bottom: { style: 'thin' }, right: { style: 'thin' }
          };
        });
      });

      const widths = [20, 18, 35, 25, 25, 25, 25, 20, 25, 15];
      widths.forEach((w, i) => worksheet.getColumn(i + 1).width = w);

      workbook.xlsx.writeBuffer().then((buffer) => {
        const fileName = `price_list_${this.priceListName || 'export'}_${format(new Date(), 'yyyyMMdd_HHmmss')}.xlsx`;
        FileSaver.saveAs(new Blob([buffer]), fileName);
        this.toastr.success(`Exported ${this.filteredItems.length} items successfully`, 'Export Complete');
      });

    } catch (error) {
      console.error('Error downloading filtered Excel:', error);
      this.toastr.error('Failed to download Excel file', 'Error');
    }
  }
  /**
   * Save form submit
   */
  saveFormsubmit(f: NgForm) {
    if (this.combinedMode) {
      this.saveCombinedPrices();
      return;
    }

    if (!f.valid) {
      this.toastr.warning('Please fill all required fields', 'Warning');
      return;
    }

    if (!this.priceListName || !this.priceListName.trim()) {
      this.toastr.warning('Please enter Price List Name', 'Warning');
      return;
    }
    
    let dataModel = { ...this.model };
    dataModel.name = this.priceListName;
    dataModel.effective_date = this.effectiveDate;
    
    // Clean up items
    if (dataModel.items && dataModel.items.length > 0) {
      dataModel.items = dataModel.items.map((item: any) => ({
        id: item.id,
        item_id: item.item_id,
        item_no: item.item_no,
        item_name: item.item_name,
           manufacturer_id: item.manufacturer_id,
        brand_name: item.brand_name,
        p_prefered_vendor_id: item.p_prefered_vendor_id,
        supplier_name: item.supplier_name,
        price: item.price || 0,
        price_list_date: item.price_list_date || this.effectiveDate,
        is_updated_from_excel: item.is_updated_from_excel || false
      }));
    }
    
    console.log("Saving dataModel:", dataModel);
    let itemId = dataModel.id;
    
    if (itemId == "" || itemId == undefined || itemId == 0) {
      this.saveItem(dataModel);
    } else {
      this.updateItem(dataModel);
    }
  }

  /**
   * Save new price list
   */
  saveItem(model: any) {
    this.loading = true;
    
    this.apiService.post('pricelist/add', model).subscribe({
      next: (response: any) => {
        this.loading = false;
        if (response.status === "success") {
          this.toastr.success(response.message || 'Price list saved successfully', 'Success');
          this.masterService.setDataList(response.data);
              FinditemComponent.clearCache();
          this.modalService.close();
        } else {
          this.toastr.error(response.message || 'Failed to save price list', 'Error');
        }
      },
      error: (error) => {
        this.loading = false;
        console.error('Save error:', error);
        this.toastr.error(error.error?.message || 'Error saving price list', 'Error');
      }
    });
  }

  /**
   * Update existing price list
   */
  updateItem(model: any) {
    let itemId = model.id;
    this.loading = true;
    
    this.apiService.post(`pricelist/update/${itemId}`, model).subscribe({
      next: (response: any) => {
        this.loading = false;
        if (response.status === "success") {
          this.toastr.success(response.message || 'Price list updated successfully', 'Success');
          this.masterService.setDataList(response.data);
              FinditemComponent.clearCache();
          this.modalService.close();
        } else {
          this.toastr.error(response.message || 'Failed to update price list', 'Error');
        }
      },
      error: (error) => {
        this.loading = false;
        console.error('Update error:', error);
        this.toastr.error(error.error?.message || 'Error updating price list', 'Error');
      }
    });
  }

  /**
  * Push combined prices back into the 4 real price lists, one at a time.
  */
  saveCombinedPrices() {
    const types = Object.keys(this.priceListRefs);
    if (types.length === 0) {
      this.toastr.warning('No matching price lists found to update', 'Warning');
      return;
    }
    this.loading = true;
    this.updateNextCombined(types, 0);
  }

  private updateNextCombined(types: string[], index: number) {
    if (index >= types.length) {
      this.loading = false;
      this.toastr.success('Bulk price update completed.', 'Success');
      this.modalService.close();
      return;
    }

    const type = types[index];
    const ref = this.priceListRefs[type];

    const items = this.originalItems.map((row: any) => ({
      id: row[type + '_row_id'],
      item_id: row.item_id,
      item_no: row.item_no,
      item_name: row.item_name,
      manufacturer_id: row.manufacturer_id,
      brand_name: row.brand_name,
      p_prefered_vendor_id: row.p_prefered_vendor_id,
      supplier_name: row.supplier_name,
      price: row[type] || 0,
      price_list_date: this.effectiveDate,
      is_updated_from_excel: row.is_updated_from_excel || false
    }));

    const dataModel = {
      id: ref.id,
      name: ref.name,
      effective_date: this.effectiveDate,
      items
    };

    this.apiService.post(`pricelist/update/${ref.id}`, dataModel).subscribe({
      next: () => {
        this.updateNextCombined(types, index + 1);
      },
      error: (err) => {
        console.error(`Error updating ${ref.name}:`, err);
        this.toastr.error(`Failed to update ${ref.name}`, 'Error');
        this.updateNextCombined(types, index + 1);
      }
    });
  }

  send() {
    this.ngForm.onSubmit(undefined);
  }

  back() {
    this.router.navigateByUrl('purchase/comparequotation');
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    if (type == "period_indicator") {
      const modalRef = this.mService.open(PeriodIndicatorComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
    }
  }
}