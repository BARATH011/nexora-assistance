import { Component, Input, ViewChild, ElementRef } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';
import { AlertService } from 'src/app/_services/alert.service'; 
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-file-upload-modal',
  templateUrl: './file-upload-modal.component.html',
  styleUrls: ['./file-upload-modal.component.scss']
})
export class FileUploadModalComponent {
  @Input() parentType: string = 'file';
  @Input() parentId: number = 0;
  @Input() uploadType: string = 'attachment'; 
  
  @ViewChild('fileInput') fileInput!: ElementRef;
  
  files: File[] = [];
  isDragging = false;
  uploading = false;
  uploadProgress = 0;
  errors: string[] = [];

  renamedFiles: { original: File; renamed: File | null }[] = [];

  constructor(
    public activeModal: NgbActiveModal,
    private apiService: ApiService,
    private toastr: ToastrService,
    private alertService: AlertService 
  ) {}

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;

    const droppedFiles = event.dataTransfer?.files;
    if (droppedFiles && droppedFiles.length > 0) {
      this.addFiles(Array.from(droppedFiles));
    }
  }

  onFileSelected(event: any) {
    const selectedFiles = event.target.files;
    if (selectedFiles && selectedFiles.length > 0) {
      this.addFiles(Array.from(selectedFiles));
    }
  }

  async addFiles(newFiles: File[]) {
    console.log("uploadType:", this.uploadType);
    console.log("parentType:", this.parentType);
    
    // For excel or pricelist upload, only allow one file
    if (this.uploadType === 'excel' || this.uploadType === 'pricelist') {
      
      // Check if there's already a file
      if (this.files.length > 0) {
        const errorMessage = 'Only one Excel file is allowed. Please remove the existing file before adding another.';
        this.errors.push(errorMessage);
        await this.alertService.showAlert('Error', errorMessage, 'error');
        return;
      }
      
      // Check if multiple files are being uploaded at once
      if (newFiles.length > 1) {
        const errorMessage = 'Only one Excel file can be uploaded at a time';
        this.errors.push(errorMessage);
        await this.alertService.showAlert('Error', errorMessage, 'error');
        return;
      }
      
      // Validate file type
      const file = newFiles[0];
      const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
      const allowedExcelTypes = ['.xls', '.xlsx', '.csv'];
      
      if (!allowedExcelTypes.includes(ext)) {
        const errorMessage = `Invalid file type. Please upload Excel files only (.xls, .xlsx, .csv)`;
        this.errors.push(errorMessage);
        await this.alertService.showAlert('Error', errorMessage, 'error');
        return;
      }
      
      // Add the Excel file without rename prompt
      this.files.push(file);
      this.renamedFiles.push({ original: file, renamed: null });
      
    } else {
      // For attachment upload (images, PDFs, etc.)
      const allowedTypes = ['.jpg', '.jpeg', '.png', '.gif', '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.csv'];
      
      const validFiles = newFiles.filter(file => {
        const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
        if (allowedTypes.includes(ext)) {
          return true;
        } else {
          const errorMessage = `File type not allowed: ${file.name}`;
          this.errors.push(errorMessage);
          this.alertService.showAlert('Error', errorMessage, 'error');
          return false;
        }
      });

      if (validFiles.length === 0) return;
      
      const renameResult = await this.alertService.showConfirm(
        'Rename Files',
        `You are about to add ${validFiles.length} file(s). Do you want to rename them?`
      );

      if (renameResult.isConfirmed) {
        for (let i = 0; i < validFiles.length; i++) {
          const file = validFiles[i];
          
          const fileExtension = file.name.split('.').pop() || '';
          const fileNameWithoutExt = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
          
          const promptResult = await this.alertService.promptForInput(
            `Rename File ${i + 1} of ${validFiles.length}`,
            'Enter new filename (without extension)',
            fileNameWithoutExt
          );

          if (promptResult.isConfirmed && promptResult.value) {
            const cleanFileName = promptResult.value.replace(/\s+/g, '_').replace(/[^\w\-_]/g, '');
            const newFileName = `${cleanFileName}.${fileExtension}`;
            
            const renamedFile = new File([file], newFileName, {
              type: file.type,
              lastModified: file.lastModified
            });
            
            this.files.push(renamedFile);
            this.renamedFiles.push({ original: file, renamed: renamedFile });
            
            this.toastr.info(`File renamed to: ${newFileName}`, 'Renamed');
          } else {
            this.files.push(file);
            this.renamedFiles.push({ original: file, renamed: null });
          }
        }
      } else {
        validFiles.forEach(file => {
          this.files.push(file);
          this.renamedFiles.push({ original: file, renamed: null });
        });
      }
    }
  }

  removeFile(index: number) {
    this.files.splice(index, 1);
    this.renamedFiles.splice(index, 1);
  }

  clearErrors() {
    this.errors = [];
  }

  async uploadFiles() {
    if (this.files.length === 0) {
      this.toastr.warning('Please select files to upload', 'No Files');
      return;
    }

    this.uploading = true;
    this.uploadProgress = 0;
    this.clearErrors();

    if (this.uploadType === 'excel' || this.uploadType === 'pricelist') {
      console.log('Processing Excel file for', this.uploadType, 'parentType:', this.parentType);
      const file = this.files[0];
      
      try {
        // Read the Excel file and convert to JSON
        const fileData = await this.readExcelFile(file);
        
        // For pricelist, just return the data without backend upload
        if (this.uploadType === 'pricelist') {
          this.uploading = false;
          this.activeModal.close({ 
            success: true, 
            excelData: fileData,
            message: 'Excel file processed successfully'
          });
          return;
        }
        
        // Determine which API endpoint to use based on parentType
        let endpoint = '';
        let tableName = '';
        
        if (this.parentType === 'items') {
          endpoint = 'items/uploadexcel';
          tableName = 'items';
        } else if (this.parentType === 'businesspartner') {
          endpoint = 'businesspartner/uploadexcel';
          tableName = 'businesspartner';
        } else if (this.parentType === 'file') {
          // Default to items for backward compatibility
          endpoint = 'items/uploadexcel';
          tableName = 'items';
        } else {
          // For any other parent types, you can add more conditions
          // This will use the parentType as the endpoint
          endpoint = `${this.parentType}/uploadexcel`;
          tableName = this.parentType;
        }
        
        // Prepare payload
        const payload = {
          data: fileData,
          tableName: tableName
        };
        
        console.log('Uploading to endpoint:', endpoint);
        console.log('Payload:', payload);
        
        // Use the postExcel method from ApiService
        this.apiService.postExcel(endpoint, payload, false).subscribe({
          next: (blob: Blob) => {
            this.uploading = false;
            
            // Check if blob is an Excel file (result download)
            if (blob.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') {
              // Trigger download for error report
              const url = window.URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `${tableName}_upload_result_${new Date().getTime()}.xlsx`;
              document.body.appendChild(a);
              a.click();
              
              setTimeout(() => {
                document.body.removeChild(a);
                window.URL.revokeObjectURL(url);
              }, 100);
              
              this.toastr.success(`✅ Excel file processed successfully! ${tableName === 'businesspartner' ? 'Business Partners' : 'Items'} upload result downloaded.`, 'Success', {
                timeOut: 5000,
                progressBar: true,
                closeButton: true
              });
              
              setTimeout(() => {
                this.activeModal.close({ success: true, message: 'File downloaded', downloaded: true });
              }, 1500);
              
            } else {
              // Try to parse as JSON response
              const reader = new FileReader();
              reader.onload = (e: any) => {
                try {
                  const result = JSON.parse(e.target.result);
                  if (result.success === true || result.status === 'success') {
                    this.toastr.success(result.message || `${tableName === 'businesspartner' ? 'Business Partners' : 'Items'} uploaded successfully`, 'Success');
                    this.activeModal.close(result);
                  } else {
                    this.toastr.error(result.message || 'Upload failed', 'Error');
                    this.activeModal.dismiss('error');
                  }
                } catch (parseError) {
                  this.toastr.error('Invalid response from server', 'Error');
                  this.activeModal.dismiss('error');
                }
              };
              reader.readAsText(blob);
            }
          },
          error: (error) => {
            this.uploading = false;
            console.error('Upload error:', error);
            this.toastr.error(error.error?.message || error.message || 'Error uploading Excel file', 'Error');
            this.activeModal.dismiss('error');
          }
        });
        
      } catch (error: any) {
        this.uploading = false;
        console.error('Error reading Excel file:', error);
        this.toastr.error(error.message || 'Error processing Excel file', 'Error');
        this.activeModal.dismiss('error');
      }
    } else {
      // Original attachment upload logic
      const formData = new FormData();
      
      this.files.forEach(file => {
        formData.append('files', file, file.name);
      });

      formData.append('temp_no', '');
      formData.append('actual_item_id', '');

      console.log('Uploading to:', `uploadAttachment/${this.parentType}/${this.parentId}`);

      this.apiService.post(`uploadAttachment/${this.parentType}/${this.parentId}`, formData, {}, false)
        .subscribe({
          next: (response: any) => {
            this.uploading = false;
            this.uploadProgress = 100;
            
            if (response.status === 'success') {
              this.toastr.success('Files uploaded successfully', 'Success');
              this.activeModal.close(response.attachments_list);
            } else {
              this.toastr.error(response.message || 'Upload failed', 'Error');
              this.activeModal.dismiss('error');
            }
          },
          error: (error) => {
            this.uploading = false;
            console.error('Upload error:', error);
            this.toastr.error(error.error?.message || 'Error uploading files', 'Error');
            this.activeModal.dismiss('error');
          }
        });
    }
  }

// async uploadFiles() {
//   if (this.files.length === 0) {
//     this.toastr.warning('Please select files to upload', 'No Files');
//     return;
//   }

//   this.uploading = true;
//   this.uploadProgress = 0;
//   this.clearErrors();

//   if (this.uploadType === 'excel' || this.uploadType === 'pricelist') {
//     console.log('Processing Excel file for', this.uploadType, 'parentType:', this.parentType);
//     const file = this.files[0];
    
//     try {
//       // Read the Excel file and convert to JSON
//       const fileData = await this.readExcelFile(file);
      
//       // For pricelist, just return the data without backend upload
//       if (this.uploadType === 'pricelist') {
//         this.uploading = false;
//         this.activeModal.close({ 
//           success: true, 
//           excelData: fileData,
//           message: 'Excel file processed successfully'
//         });
//         return;
//       }
      
//       // TRANSFORM DATA BASED ON PARENT TYPE
//       let transformedData = fileData;
      
//       if (this.parentType === 'items') {
//         transformedData = this.transformItemsData(fileData);
//       } else if (this.parentType === 'businesspartner') {
//         transformedData = this.transformBusinessPartnerData(fileData);
//       }
      
//       // Determine which API endpoint to use based on parentType
//       let endpoint = '';
//       let tableName = '';
      
//       if (this.parentType === 'items') {
//         endpoint = 'items/uploadexcel';
//         tableName = 'items';
//       } else if (this.parentType === 'businesspartner') {
//         endpoint = 'businesspartner/uploadexcel';
//         tableName = 'businesspartner';
//       } else if (this.parentType === 'file') {
//         endpoint = 'items/uploadexcel';
//         tableName = 'items';
//       } else {
//         endpoint = `${this.parentType}/uploadexcel`;
//         tableName = this.parentType;
//       }
      
//       // Prepare payload with transformed data
//       const payload = {
//         data: transformedData,
//         tableName: tableName
//       };
      
//       console.log('Uploading to endpoint:', endpoint);
//       console.log('Transformed payload:', payload);
      
//       // Use the postExcel method from ApiService
//       this.apiService.postExcel(endpoint, payload, false).subscribe({
//         next: (blob: Blob) => {
//           this.uploading = false;
          
//           if (blob.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') {
//             const url = window.URL.createObjectURL(blob);
//             const a = document.createElement('a');
//             a.href = url;
//             a.download = `${tableName}_upload_result_${new Date().getTime()}.xlsx`;
//             document.body.appendChild(a);
//             a.click();
            
//             setTimeout(() => {
//               document.body.removeChild(a);
//               window.URL.revokeObjectURL(url);
//             }, 100);
            
//             this.toastr.success(`✅ Excel file processed successfully!`, 'Success');
            
//             setTimeout(() => {
//               this.activeModal.close({ success: true, message: 'File downloaded', downloaded: true });
//             }, 1500);
            
//           } else {
//             const reader = new FileReader();
//             reader.onload = (e: any) => {
//               try {
//                 const result = JSON.parse(e.target.result);
//                 if (result.success === true || result.status === 'success') {
//                   this.toastr.success(result.message || 'Upload successful', 'Success');
//                   this.activeModal.close(result);
//                 } else {
//                   this.toastr.error(result.message || 'Upload failed', 'Error');
//                   this.activeModal.dismiss('error');
//                 }
//               } catch (parseError) {
//                 this.toastr.error('Invalid response from server', 'Error');
//                 this.activeModal.dismiss('error');
//               }
//             };
//             reader.readAsText(blob);
//           }
//         },
//         error: (error) => {
//           this.uploading = false;
//           console.error('Upload error:', error);
//           this.toastr.error(error.error?.message || error.message || 'Error uploading Excel file', 'Error');
//           this.activeModal.dismiss('error');
//         }
//       });
      
//     } catch (error: any) {
//       this.uploading = false;
//       console.error('Error reading Excel file:', error);
//       this.toastr.error(error.message || 'Error processing Excel file', 'Error');
//       this.activeModal.dismiss('error');
//     }
//   } else {
   
//   }
// }

// Add transformation method for items
// transformItemsData(excelData: any[]): any[] {
//   const transformedData = [];
  
//   for (const row of excelData) {
//     // Helper function to get value with exact key matching
//     const getValue = (key: string): string => {
//       const value = row[key];
//       if (value !== undefined && value !== null && value !== '') {
//         return value.toString().trim();
//       }
//       return '';
//     };
    
//     // Map using the exact Excel headers
//     const item = {
//       'Model No': getValue('Model No'),
//       'Description': getValue('Description'),
//       'Item Group': getValue('Item Group'),
//       'Sub Group - 1': getValue('Sub Group - 1'),
//       'Sub Group - 2': getValue('Sub Group - 2'),
//       'HSN Code': getValue('HSN Code'),
//       'Manufacturer': getValue('Manufacturer'),
//       'manage item by': getValue('manage item by'),
//       'Item Code': getValue('Item Code'),
//       'Uom Code': getValue('Uom Code')
//     };
    
//     // Only add if it has Model No and Description
//     if (item['Model No'] && item['Description']) {
//       transformedData.push(item);
//     } else {
//       console.warn('Skipping row - missing Model No or Description:', row);
//     }
//   }
  
//   console.log('Transformed items data:', transformedData);
//   return transformedData;
// }

// Add transformation method for business partner
// transformBusinessPartnerData(excelData: any[]): any[] {
//   const transformedData = [];
  
//   for (const row of excelData) {
//     const getValue = (key: string): string => {
//       const value = row[key];
//       if (value !== undefined && value !== null && value !== '') {
//         return value.toString().trim();
//       }
//       return '';
//     };
    
//     const partner = {
//       'Buyer': getValue('Buyer'),
//       'Buyer Address': getValue('Buyer Address'),
//       'Consignee Address': getValue('Consignee Address'),
//       'Phone Number': getValue('Phone Number'),
//       'City': getValue('City'),
//       'State': getValue('State'),
//       'GSTIN/UIN': getValue('GSTIN/UIN'),
//       'Partner Type': getValue('Partner Type')
//     };
    
//     if (partner['Buyer']) {
//       transformedData.push(partner);
//     }
//   }
  
//   return transformedData;
// }



  readExcelFile(file: File): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e: any) => {
        try {
          const bstr: string = e.target.result;
          const wb: XLSX.WorkBook = XLSX.read(bstr, { type: 'binary' });
          
          if (!wb.SheetNames || wb.SheetNames.length === 0) {
            reject(new Error('The Excel file is empty or invalid'));
            return;
          }
          
          const wsname: string = wb.SheetNames[0];
          const ws: XLSX.WorkSheet = wb.Sheets[wsname];
          
          const data = XLSX.utils.sheet_to_json(ws, { 
            header: 1,
            raw: false,
            defval: null
          });
          
          if (!data || data.length < 2) {
            reject(new Error('The file must contain headers and at least one row of data'));
            return;
          }
          
          const headers = data[0] as string[];
          const rows = data.slice(1);
          
          const nonEmptyRows = rows.filter((row: any) =>
            row && row.some((cell: any) => cell !== null && cell !== undefined && cell !== '')
          );
          
          if (nonEmptyRows.length === 0) {
            reject(new Error('No valid data rows found in the file'));
            return;
          }
          
          const formattedData = nonEmptyRows.map((row: any[]) => {
            const obj: any = {};
            headers.forEach((header, index) => {
              if (header && header.toString().trim() !== '') {
                const cleanHeader = header.toString().trim();
                obj[cleanHeader] = row[index] !== undefined ? row[index] : null;
              }
            });
            return obj;
          });
          
          console.log('Converted Excel data:', formattedData);
          resolve(formattedData);
          
        } catch (error: any) {
          reject(new Error(`Error parsing Excel file: ${error.message}`));
        }
      };
      
      reader.onerror = () => {
        reject(new Error('Error reading file'));
      };
      
      reader.readAsBinaryString(file);
    });
  }

//   readExcelFile(file: File): Promise<any[]> {
//   return new Promise((resolve, reject) => {
//     const reader = new FileReader();
    
//     reader.onload = (e: any) => {
//       try {
//         // Use array buffer instead of binary string for better encoding
//         const data = new Uint8Array(e.target.result);
//         const wb: XLSX.WorkBook = XLSX.read(data, { type: 'array' });
        
//         if (!wb.SheetNames || wb.SheetNames.length === 0) {
//           reject(new Error('The Excel file is empty or invalid'));
//           return;
//         }
        
//         const wsname: string = wb.SheetNames[0];
//         const ws: XLSX.WorkSheet = wb.Sheets[wsname];
        
//         // IMPORTANT: Use sheet_to_json with header: 1 to get raw data first
//         const rawData = XLSX.utils.sheet_to_json(ws, { 
//           header: 1,
//           defval: null
//         });
        
//         if (!rawData || rawData.length < 2) {
//           reject(new Error('The file must contain headers and at least one row of data'));
//           return;
//         }
        
//         // Get headers from the first row - preserve them EXACTLY as they are
//         const headers = rawData[0] as string[];
//         const rows = rawData.slice(1);
        
//         // Filter out empty rows
//         const nonEmptyRows = rows.filter((row: any) =>
//           row && row.some((cell: any) => cell !== null && cell !== undefined && cell !== '')
//         );
        
//         if (nonEmptyRows.length === 0) {
//           reject(new Error('No valid data rows found in the file'));
//           return;
//         }
        
//         // Create objects with EXACT header names (no trimming, no normalization)
//         const formattedData = nonEmptyRows.map((row: any[]) => {
//           const obj: any = {};
//           headers.forEach((header, index) => {
//             // Keep the header exactly as it appears in Excel
//             if (header !== undefined && header !== null && header !== '') {
//               const cellValue = row[index];
//               // Preserve the value exactly
//               obj[header] = (cellValue !== undefined && cellValue !== null) ? cellValue : null;
//             }
//           });
//           return obj;
//         });
        
//         console.log('Original Excel headers:', headers);
//         console.log('First row data:', formattedData[0]);
//         resolve(formattedData);
        
//       } catch (error: any) {
//         reject(new Error(`Error parsing Excel file: ${error.message}`));
//       }
//     };
    
//     reader.onerror = () => {
//       reject(new Error('Error reading file'));
//     };
    
//     // Use readAsArrayBuffer for better encoding support
//     reader.readAsArrayBuffer(file);
//   });
// }
  async renameFileAtIndex(index: number) {
    const file = this.files[index];
    
    const fileExtension = file.name.split('.').pop() || '';
    const fileNameWithoutExt = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
    
    const promptResult = await this.alertService.promptForInput(
      'Rename File',
      'Enter new filename (without extension)',
      fileNameWithoutExt
    );

    if (promptResult.isConfirmed && promptResult.value) {
      const cleanFileName = promptResult.value.replace(/\s+/g, '_').replace(/[^\w\-_]/g, '');
      const newFileName = `${cleanFileName}.${fileExtension}`;
      
      const renamedFile = new File([file], newFileName, {
        type: file.type,
        lastModified: file.lastModified
      });
      
      this.files[index] = renamedFile;
      
      this.toastr.info(`File renamed to: ${newFileName}`, 'Renamed');
    }
  }

  formatFileSize(size: number): string {
    if (size < 1024) return size + ' B';
    if (size < 1024 * 1024) return (size / 1024).toFixed(1) + ' KB';
    return (size / (1024 * 1024)).toFixed(1) + ' MB';
  }

  getFileIcon(file: File): string {
    const ext = file.name.split('.').pop()?.toLowerCase();
    
    if (ext === 'pdf') return 'fa-file-pdf text-danger';
    if (['doc', 'docx'].includes(ext || '')) return 'fa-file-word text-primary';
    if (['xls', 'xlsx', 'csv'].includes(ext || '')) return 'fa-file-excel text-success';
    if (['jpg', 'jpeg', 'png', 'gif'].includes(ext || '')) return 'fa-file-image text-info';
    if (['zip', 'rar', '7z'].includes(ext || '')) return 'fa-file-archive text-warning';
    
    return 'fa-file-alt text-secondary';
  }

  wasFileRenamed(index: number): boolean {
    return this.renamedFiles[index]?.renamed !== null;
  }

  getOriginalFilename(index: number): string {
    return this.renamedFiles[index]?.original.name || '';
  }
}