
import { Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';

import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ViewAttachComponent } from './view-attach/view-attach.component';


@Component({
  selector: 'app-attachments',

  templateUrl: './attachments.component.html',
  styleUrl: './attachments.component.scss',

})
export class AttachmentsComponent {
  @Input('edit') editMode: boolean = false;
  rowBtnConfig = [
    {
      name: 'View',
      class: 'btn-primary',
      onclick: (item: any) => {
        if (item.filetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
          item.filename?.endsWith('.xlsx') ||
          item.filename?.endsWith('.xls')) {
          this.downloadExcelFile(item);
        } else {
          this.viewFile(item);
        }
      }
    },
      {
    name: 'Download',
    class: 'btn-success btn-sm',
    onclick: (item: any) => this.downloadFile(item)
  },
    // {
    //   name: 'Delete',
    //   class: 'btn-danger',
    //   onclick: (item: any) => this.deleteFile(item.id, this.id),
    //    disabled: (item: any) => !this.editMode
    // }
  ];

  

  tableHeaders = [
    { key: 'filename', display: 'File Name' },
    { key: 'size', display: 'Size(MB)' },
    /// { key: 'filepath', display: 'File Path' },
    { key: 'created_at', display: 'Attachment Date', format: 'dateFormat' },
    //{key:'is_active', display:'Status', condition: (item) => item.is_active === 1 ? 'Active' : 'Inactive'},
  ];


  //


  @Input('attachData') attachData = [];
  //@Output() attachments_list = new EventEmitter<any>();
  @Input('id') id: any = '';
  @Input('type') type: any;
  fileUrl = DattaConfig.fileUrl;
  @Output() attachmentsChanged = new EventEmitter<any[]>();
  loading = false;
  returnUrl: string | undefined;

  @ViewChild('fileInput') fileInput!: ElementRef;


  errors: Array<string> = [];


  // fileExt: string = "JPG, GIF, PNG, PDF";
  fileExt: string = "JPG,JPEG, GIF, PNG, PDF, XLS, XLSX, DOC, DOCX, CSV";

  maxFiles: number = 5;
  maxSize: number = 10; // 5MB
  http: any;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private mService: NgbModal,
    private toastr: ToastrService
  ) { }

  ngOnInit() {
    //  if(!this.editMode){
    //   this.rowBtnConfig = [ {
    //     name: 'View',
    //     class: 'btn-primary',
    //     onclick: (item: any) => this.viewFile(item)
    //   }];
    //  }
    console.log("editmode", this.editMode);
     if (this.editMode) {
      this.rowBtnConfig.push(
        {
           name: 'Delete',
      class: 'btn-danger',
      onclick: (item: any) => this.deleteFile(item.id, this.id),
        
        })

    }
  }

  viewFile(item) {
    let imageUrl = this.fileUrl + "" + item.filepath;
    //window.open(imageUrl, '_blank');
    const modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg',
    };

    let modelContent = "<img src='" + imageUrl + "'>";
    const modalRef = this.mService.open(ViewAttachComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.imageUrl = imageUrl;
    modalRef.componentInstance.itemData = item;
  }


onFileChange(event: any) {
  let files = event.target.files;
  var reader = new FileReader();

  this.clearErrors(); // Clear previous errors before validation

  reader.onload = (event: any) => {
    //this.fileToUpload =  event.target.result;
  }
  
  // Check if there are files and if they are valid
  if (files.length === 0 || !this.isValidFiles(files)) {
    this.loading = false;
    // Reset file input to ensure change event fires next time
    if (this.fileInput) {
      this.fileInput.nativeElement.value = '';
    }
    return;
  }
  else {
    reader.readAsDataURL(event.target.files[0]);
    console.log(event.target.files);
    this.uploadAttachments(this.id ? this.id : '0', event.target.files);
  }
}
clearErrors() {
  this.errors = [];
}

onFileInputClick() {

  this.clearErrors();
}

 uploadAttachments(item_id: any, files: any[]) {
  this.loading = true;
  this.errors = [];


  if (files.length === 0 || !this.isValidFiles(files)) {
    this.loading = false;

    if (this.fileInput) {
      this.fileInput.nativeElement.value = '';
    }
    return;
  }

  const formData = new FormData(); 


  for (let j = 0; j < files.length; j++) {
    formData.append("files", files[j], files[j].name);
  }


  console.log("FormData:", formData);
  let url = "";
  url = 'uploadAttachment/' + this.type + '/' + item_id;

  this.apiService.post(url, formData)
    .subscribe(
      data => {
        if (data.status == "success") {
          this.loading = false;
          this.toastr.success(data.message, 'Success');

       
          if (this.fileInput) {
            this.fileInput.nativeElement.value = '';
          }

          this.attachData = data.attachments_list;
          this.attachmentsChanged.emit(this.attachData);
        } else {
          this.toastr.error(data.message, 'Error');
   
          if (this.fileInput) {
            this.fileInput.nativeElement.value = '';
          }
        }
      },
      error => {
        this.loading = false;
        this.toastr.error('Upload failed', 'Error');

        if (this.fileInput) {
          this.fileInput.nativeElement.value = '';
        }
      });
}
downloadFile(item: any) {
  this.loading = true;
  
  // Construct the full URL
  const fileUrl = this.fileUrl + item.filepath;
  const filename = item.filename || this.extractFilenameForDownlad(fileUrl) || 'download';
  
  // Method 1: Using fetch API with Blob (recommended)
  this.downloadFileAsBlob(fileUrl, filename);
  
  // Method 2: Alternative using XMLHttpRequest
  // this.downloadFileViaXHR(fileUrl, filename);
}

private downloadFileAsBlob(fileUrl: string, filename: string) {
  fetch(fileUrl)
    .then(response => {
      if (!response.ok) {
        throw new Error(`Failed to fetch file: ${response.status} ${response.statusText}`);
      }
      return response.blob();
    })
    .then(blob => {
 
      const url = window.URL.createObjectURL(blob);
      

      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      
      document.body.appendChild(a);
      a.click();
      
    
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      this.loading = false;
      this.toastr.success('File download started', 'Success');
    })
    .catch(error => {
      console.error('Download failed:', error);
      this.loading = false;
      this.toastr.error('Download failed', 'Error');
      
    
      this.downloadFileViaDirectLink(fileUrl, filename);
    });
}


private downloadFileViaXHR(fileUrl: string, filename: string) {
  const xhr = new XMLHttpRequest();
  xhr.open('GET', fileUrl, true);
  xhr.responseType = 'blob';
  
  xhr.onload = () => {
    if (xhr.status === 200) {
      const blob = xhr.response;
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      this.loading = false;
      this.toastr.success('File download started', 'Success');
    } else {
      this.loading = false;
      this.toastr.error('Download failed', 'Error');
    }
  };
  
  xhr.onerror = () => {
    this.loading = false;
    this.toastr.error('Download failed', 'Error');
  };
  
  xhr.send();
}

private downloadFileViaDirectLink(fileUrl: string, filename: string) {
 
  const timestamp = new Date().getTime();
  const urlWithTimestamp = fileUrl + (fileUrl.includes('?') ? '&' : '?') + 't=' + timestamp;
  
  const a = document.createElement('a');
  a.href = urlWithTimestamp;
  a.download = filename;
  a.target = '_blank'; 
  

  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  
  this.loading = false;
}

private extractFilenameForDownlad(url: string): string {
  try {

    const pathname = new URL(url).pathname;
    return pathname.substring(pathname.lastIndexOf('/') + 1);
  } catch {

    const lastSlashIndex = url.lastIndexOf('/');
    if (lastSlashIndex !== -1) {
      return url.substring(lastSlashIndex + 1).split('?')[0].split('#')[0];
    }
    return 'download';
  }
}

onSelectFiles() {
  this.clearErrors();

  if (this.fileInput) {
    this.fileInput.nativeElement.click();
  }
}

  private isValidFiles(files) {

    if (files.length > this.maxFiles) {
      this.errors.push("Error: At a time you can upload only " + this.maxFiles + " files");
      return false;
    }
    this.isValidFileExtension(files);
    return this.errors.length === 0;
  }
  private isValidFileExtension(files) {

    var extensions = (this.fileExt.split(','))
      .map(function (x) { return x.toLocaleUpperCase().trim() });
    for (var i = 0; i < files.length; i++) {
      // Get file extension
      var ext = files[i].name.toUpperCase().split('.').pop() || files[i].name;
      // Check the extension exists
      var exists = extensions.includes(ext);
      if (!exists) {
        this.errors.push("Error (Extension): " + files[i].name);
      }
      // Check file size
      this.isValidFileSize(files[i]);
    }
  }

  // private isValidFileSize(file) {
  //   var fileSizeinMB = file.size / (1024 * 1000);
  //   var size = Math.round(fileSizeinMB * 100) / 100; // convert upto 2 decimal place
  //   if (size > this.maxSize)
  //     this.errors.push("Error (File Size): " + file.name + ": exceed file size limit of " + this.maxSize + "MB ( " + size + "MB )");
  // }

  
  private isValidFileSize(file) {
    var fileSizeinMB = file.size / (1024 * 1000);
    var size = Math.round(fileSizeinMB * 100) / 100; 
    if (size > this.maxSize)
      this.errors.push("Error (File Size): " + file.name + ": exceed file size limit of " + this.maxSize + "MB ( " + size + "MB )");
  }


  deleteFile(file_id: any, item_id: any) {
    this.apiService.post('deleteAttachment', { file_id: file_id, item_id: item_id ? item_id : 0, attach_type: this.type })
      .subscribe(
        data => {
          if (data.status == "success") {
            this.loading = false;
            this.toastr.success(data.message, 'Success');
            if (this.fileInput) {
              this.fileInput.nativeElement.value = '';
            }
            // this.getAll();
            this.attachData = data.attachments_list;
          }
          else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }

  async downloadExcelFile(item: any): Promise<void> {
    try {
      // Construct full URL
      const fileUrl = this.fileUrl + item.filepath;

      // Fetch the file content
      const response = await fetch(fileUrl);

      if (!response.ok) {
        throw new Error(`Failed to fetch file: ${response.status} ${response.statusText}`);
      }

      // Get the file content as Blob
      const blob = await response.blob();

      // Verify it's actually an Excel file
      if (!blob.type.includes('spreadsheetml')) {
        console.warn('Downloaded file might not be Excel:', blob.type);
      }

      // Determine filename
      const filename = item.filename ||
        this.extractFilename(fileUrl) ||
        'download.xlsx';

      // Save the file
      this.saveFile(blob, filename);
    } catch (error) {
      console.error('Download failed:', error);
      throw error; // Re-throw for error handling in calling code
    }
  }

  private saveFile(blob: Blob, filename: string) {

    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename || 'download.xlsx';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);

  }

  private extractFilename(url: string): string | null {
    try {
      const urlObj = new URL(url);
      const pathname = urlObj.pathname;
      return pathname.substring(pathname.lastIndexOf('/') + 1);
    } catch {
      return null;
    }
  }
}

