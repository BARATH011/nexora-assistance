import { Component, ElementRef, OnInit, ViewChild, AfterViewInit, Input } from '@angular/core';
import * as XLSX from 'xlsx';
import { FormBuilder, FormGroup, NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { DattaConfig } from 'src/app/app-config';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { SharedService } from 'src/app/shared/shared.service';
import { HttpClient } from '@angular/common/http';


@Component({
  selector: 'app-excel-upload',
  //standalone: true,
  // imports: [],
  templateUrl: './excel-upload.component.html',
  styleUrl: './excel-upload.component.scss'
})
export class ExcelUploadComponent {

  file: File | null = null;
  loading = false;
  settingsData: any = { PageName: '', Query: '' };
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  constructor(private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private mService: NgbModal,
    private toastr: ToastrService,
    private userAccessService: UserAccessService,
    private masterService: MasterdataService,
    private sharedService: SharedService,  // Inject the shared service
    private http: HttpClient
  ) { }



  page_list = [
    { page_name: 'items', page_list: 'Item List' },
    { page_name: 'vehicles', page_list: 'Vehicles' },
    { page_name: 'machines', page_list: 'Machines' },
    { page_name: 'businesspartners', page_list: 'Business Partner' },
    { page_name: 'sales_invoice_items', page_list: 'Sales Invoices' },
    { page_name: 'purchase_invoice_items', page_list: 'Purchase Invoices' },
    // { page_name: 'bp_opening_balance', page_list: 'Business Partner Open Balance' },
    { page_name: 'stock_opening_balance', page_list: 'Stock Opening Balance' },
    { page_name: 'bp_opening_balance', page_list: 'Bp Opening Balance' },
    { page_name: 'item_groups_update', page_list: 'Item Groups Update' }

  ];

  onOptionChange(event: Event) {
    const selectElement = event.target as HTMLSelectElement;
    const selectedValue = selectElement.value;
    this.settingsData.PageName = selectedValue;
    //alert(this.settingsData.PageName);

    this.settingsData.Query = `select * from ${this.settingsData.PageName}`;


  }

  onFileChange(event: any) {
    const target: DataTransfer = <DataTransfer>(event.target);
    if (target.files.length !== 1) throw new Error('Cannot upload multiple files');
    this.file = target.files[0];
  }

  downloadSample() {
    if (!this.settingsData.PageName) {
      this.toastr.warning('Please select a master list first');
      return;
    }

    this.apiService.post('settings/downloadsample', { tableName: this.settingsData.PageName }, { responseType: 'blob' })
      .subscribe(
        (blob: Blob) => {
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `sample_${this.settingsData.PageName}.xlsx`;
          a.click();
          window.URL.revokeObjectURL(url);
          this.toastr.success('Sample file downloaded');
        },
        error => {
          console.error('Download error:', error);
          this.toastr.error('Failed to download sample file');
        }
      );
  }

  // upload() {
  //   if (!this.file) return;

  //   const reader: FileReader = new FileReader();
  //   reader.onload = (e: any) => {
  //     const bstr: string = e.target.result;
  //     const wb: XLSX.WorkBook = XLSX.read(bstr, { type: 'binary' });
  //     const wsname: string = wb.SheetNames[0];
  //     const ws: XLSX.WorkSheet = wb.Sheets[wsname];
  //     const data = XLSX.utils.sheet_to_json(ws, { header: 1 });

  //     // Convert data to an array of objects
  //     const headers = data[0] as string[];
  //     const rows = data.slice(1);
  //     const formattedData = rows.map(row => {
  //       const obj: any = {};
  //       headers.forEach((header, index) => {
  //         obj[header] = row[index];
  //       });
  //       return obj;
  //     });


  //     this.apiService.post('settings/uploadexcel', { data: formattedData, tableName: this.settingsData.PageName })
  //       .subscribe(
  //         data => {
  //           // Extract column names from the fetched data
  //           this.toastr.success('Data uploaded successfully');
  //           console.log('Upload response:', data);


  //         },
  //         error => {
  //           console.error('Error uploading data:', error);
  //           this.toastr.error('Failed to upload data'); // Display error message


  //         }
  //       );
  //   };
  //   reader.readAsBinaryString(this.file);
  // }

upload() {
  if (!this.file) return;

  const reader: FileReader = new FileReader();
  reader.onload = (e: any) => {
    const data = new Uint8Array(e.target.result);
    const workbook = XLSX.read(data, { type: 'array' });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    
    // Use sheet_to_json with header option to skip empty rows
    const jsonData = XLSX.utils.sheet_to_json(firstSheet, {
      header: 1,
      defval: "",
      blankrows: false
    });
    
    if (!jsonData || jsonData.length === 0) {
      this.toastr.error('No data found in the Excel file');
      return;
    }
    
    // Find headers (first non-empty row)
    let headers: string[] = [];
    let dataStartIndex = 0;
    
    for (let i = 0; i < jsonData.length; i++) {
      const row = jsonData[i] as any[];
      const nonEmptyCells = row.filter(cell => cell !== undefined && cell !== null && cell !== "");
      
      if (nonEmptyCells.length > 0) {
        if (headers.length === 0) {
          // This row contains headers
          headers = row.map(cell => cell?.toString() || "");
          dataStartIndex = i + 1;
        }
        break;
      }
    }
    
    if (headers.length === 0) {
      this.toastr.error('Could not find headers in the Excel file');
      return;
    }
    
    // Get data rows
    const formattedData = [];
    for (let i = dataStartIndex; i < jsonData.length; i++) {
      const row = jsonData[i] as any[];
      const hasData = row.some(cell => cell !== undefined && cell !== null && cell !== "");
      
      if (hasData) {
        const obj: any = {};
        headers.forEach((header, index) => {
          if (header && header.trim() !== "") {
            let value = row[index];
            
            // Handle date values
            if (value && typeof value === 'object' && value instanceof Date) {
              value = XLSX.SSF.format('yyyy-mm-dd', value);
            } else if (value && typeof value === 'string' && value.includes('-') && (value.includes(':') || value.match(/\d{4}-\d{2}-\d{2}/))) {
              // If it's a date string with time, remove the time part
              value = value.split(' ')[0];
            }
            
            obj[header] = value !== undefined && value !== null ? value : "";
          }
        });
        formattedData.push(obj);
      }
    }
    
    console.log('Formatted data to upload:', formattedData);
    
    if (formattedData.length === 0) {
      this.toastr.warning('No valid data rows found');
      return;
    }
    
    this.apiService.post('settings/uploadexcel', { data: formattedData, tableName: this.settingsData.PageName })
      .subscribe(
        response => {
          this.toastr.success('Data uploaded successfully');
          console.log('Upload response:', response);
        },
        error => {
          console.error('Error uploading data:', error);
          this.toastr.error('Failed to upload data');
        }
      );
  };
  reader.readAsArrayBuffer(this.file);
}


  getpagelist() {

  }

}
