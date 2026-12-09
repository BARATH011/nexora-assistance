import { Component, ElementRef, OnInit, ViewChild, Input } from '@angular/core';
import { FormBuilder, FormGroup, NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { DattaConfig } from 'src/app/app-config';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { EditSetttingComponent } from './edit-settting/edit-settting.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { MenuSortOrderComponent } from './menu-sort-order/menu-sort-order.component';

@Component({
  selector: 'app-websettings',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './websettings.component.html',
  styleUrl: './websettings.component.scss'
})
export class WebsettingsComponent implements OnInit {
  settingsForm: FormGroup;
  buttonConfig: any = [];
  model: any = {}
  currency_list: any = [];
  id: any;
  type: any;
  fileUrl = DattaConfig.fileUrl;

  editorData = '<p>Initial content</p>';
  userview_list: any = [
    { id: "menuview", name: "Menu View" },
    { id: "tabview", name: "Tab View" },
  ];

  loading = false;
  returnUrl: string | undefined;

  @ViewChild('fileInput') fileInput!: ElementRef;
  rowBtnConfig = [
    {
      name: 'Edit',
      class: 'btn-primary',
      onclick: (item: any) => this.editItem(item)
    }
  ];
  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'title', display: 'Menu Name' },
    { key: 'type', display: 'Type' },
    { key: 'url', display: 'Url' },

  ];
  errors: Array<string> = [];
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5; // 5MB
  settingsData: any = { app_name: '', app_title: '', currency: '', enable_branch: 0, enable_product_image: 0, purchase_account_enabled: 0 };
  selectedFile: File;
  selectedHeaderFile: string | Blob;
  selectedFooterFile: string | Blob;
  footer_flg: boolean = false;
  header_flg: boolean = false;
  logo_flg: boolean = false;
  menuSettingsData: any;
  tax_groups_list: any = [];
  output_taxgroup_list: any;
  input_taxgroup_list: any;
  constructor(private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private mService: NgbModal,
    private toastr: ToastrService,
    private masterService: MasterdataService
  ) { }

  ngOnInit(): void {
    this.settingsForm = this.fb.group({
      appName: ['MyApp'],
      defaultLanguage: ['en'],

      theme: ['light'],
      language: ['en'],
      username: [''],
      email: [''],
      password: [''],
      emailNotifications: [true],
      profileVisibility: ['public']
      // more fields...
    });
    this.getAll();
    this.getDropdownData();
    this.getMenuData();

    this.masterService.getDataList().subscribe(dataList => {
      this.menuSettingsData = dataList;
    });
  }


  getAll() {
    this.apiService.get('settings')
      .subscribe(
        data => {
          //  console.log(data.message);
          this.settingsData = data.data;
          this.settingsData.enable_branch = Number(this.settingsData.enable_branch);
          this.settingsData.enable_product_image = Number(this.settingsData.enable_product_image);
this.settingsData.purchase_account_enabled = Number(this.settingsData.purchase_account_enabled || 0);
          // console.log('this.dataList:'+JSON.stringify(this.dataList));
        });
  }

  getMenuData() {
    this.apiService.get('menusettings/getMenuSettings')
      .subscribe(
        data => {
          //  console.log(data.message);
          this.menuSettingsData = data.data;
          // console.log('this.dataList:'+JSON.stringify(this.dataList));
        });
  }

  getFilePath(filename) {
    return this.fileUrl + "" + filename;
  }

  onSubmit(): void {
    if (this.settingsForm.valid) {
      // handle form submission
      console.log(this.settingsForm.value);
    }
  }

  onCancel(): void {
    // handle cancel action
  }

  saveFormsubmit(f: NgForm) {
  }

  onFileSelected(event, type: any) {
    const file: File = event.target.files[0];
    if (file) {
      if (type == "logo") {
        this.selectedFile = file;
        this.logo_flg = true;
        this.uploadLogo();
      }
      else if (type == "pdf_header") {
        this.selectedHeaderFile = file;
        this.header_flg = true;
      }
      else if (type == "pdf_footer") {
        this.selectedFooterFile = file
        this.footer_flg = true;
      }
    }
  }
  onFileChange(event: any) {
    let files = event.target.files;
    var reader = new FileReader();

    reader.onload = (event: any) => {
      //this.fileToUpload =  event.target.result;
    }
    // Check if there are files and if they are valid
    if (files.length === 0 || !this.isValidFiles(files)) {
      this.loading = false;
      return;
    }
    else {
      reader.readAsDataURL(event.target.files[0]);
      console.log(event.target.files);
      this.uploadLogo();
    }


  }

  uploadLogo() {
    this.loading = true;
    this.errors = []; // Clear errors

    const formData = new FormData(); // Initialize FormData object

    // Append the file to the FormData object
    if (this.selectedFile) {
      formData.append("file", this.selectedFile); // Assuming `this.selectedFile` is set to the file object
    }
    // Log formData for debugging purposes

    let url = `settings/updateGeneral`;

    // Make the POST request with the FormData
    this.apiService.post(url, formData).subscribe(
      data => {
        this.loading = false;
        if (data.status == "success") {
          this.toastr.success(data.message, 'Success');
          this.settingsData = data.data;
          // Clear the file input field after successful upload
          if (this.fileInput) {
            this.fileInput.nativeElement.value = '';
            this.getAll();
            setTimeout(() => {
              location.reload();
            }, 2000)

            this.logo_flg = false;
          }
        } else {
          this.toastr.error(data.message, 'Error');
        }
      },
      error => {
        this.loading = false;
        this.toastr.error('An error occurred during the upload', 'Error');
      }
    );
  }



  saveGeneralSetting() {
    this.loading = true;
    this.errors = []; // Clear errors

    const formData = new FormData(); // Initialize FormData object


    console.log("this.settingsData:", this.settingsData)
    // Append additional data to the FormData object

    formData.append("app_title", this.settingsData.app_title);
    formData.append("currency", this.settingsData.currency);
    formData.append("enable_branch", this.settingsData.enable_branch);
    formData.append("enable_product_image", this.settingsData.enable_product_image);
      formData.append("purchase_account_enabled", this.settingsData.purchase_account_enabled); 
    // Append the file to the FormData object
    if (this.selectedFile) {
      formData.append("file", this.selectedFile); // Assuming `this.selectedFile` is set to the file object
    }
    // Log formData for debugging purposes
    console.log("FormData:", formData);
    let app_name = this.settingsData.app_name;
    let app_title = this.settingsData.app_title;
    let currency = this.settingsData.currency;
    let user_view = this.settingsData.user_view;
    let tax_code = this.settingsData.tax_code;
    let enable_branch = this.settingsData.enable_branch;
    let enable_product_image = this.settingsData.enable_product_image;
    let purchase_account_enabled = this.settingsData.purchase_account_enabled;
    let sales_tax_code = this.settingsData.sales_tax_code;
    let file = this.selectedFile;
    formData.append("app_name", app_name);
    let url = `settings/updateGeneral`;

    // Make the POST request with the FormData
    this.apiService.post(url, { app_title, app_name, currency, tax_code, user_view, enable_branch, enable_product_image, purchase_account_enabled, sales_tax_code }).subscribe(
      data => {
        this.loading = false;
        if (data.status == "success") {
          this.toastr.success(data.message, 'Success');
          this.settingsData = data.data;
          this.settingsData.enable_branch = Number(this.settingsData.enable_branch);
          this.settingsData.enable_product_image = Number(this.settingsData.enable_product_image);
          this.settingsData.purchase_account_enabled = Number(this.settingsData.purchase_account_enabled);
          localStorage.setItem('default_tax_code', tax_code);
          localStorage.setItem('enable_branch', enable_branch);
          localStorage.setItem('enable_product_image', enable_product_image);
          localStorage.setItem('purchase_account_enabled', purchase_account_enabled);
          // Clear the file input field after successful upload
          if (this.fileInput) {
            this.fileInput.nativeElement.value = '';

          }
        } else {
          this.toastr.error(data.message, 'Error');
        }
      },
      error => {
        this.loading = false;
        this.toastr.error('An error occurred during the upload', 'Error');
      }
    );
  }


  savePDFSetting() {
    this.loading = true;
    this.errors = []; // Clear errors

    const formData = new FormData(); // Initialize FormData object

    // Append the file to the FormData object
    formData.append("pdf_header_file", this.selectedHeaderFile); // Assuming `this.selectedFile` is the file object
    formData.append("pdf_footer_file", this.selectedFooterFile);
    // Append additional data to the FormData object
    formData.append("terms_condition", this.settingsData.terms_condition);


    // Log formData for debugging purposes
    console.log("FormData:", formData);

    let url = `settings/updatePDFSetting`;

    // Make the POST request with the FormData
    this.apiService.post(url, formData).subscribe(
      data => {
        this.loading = false;
        if (data.status == "success") {
          this.toastr.success(data.message, 'Success');
          this.settingsData = data.data;
          // Clear the file input field after successful upload
          if (this.fileInput) {
            this.fileInput.nativeElement.value = '';
          }
        } else {
          this.toastr.error(data.message, 'Error');
        }
      },
      error => {
        this.loading = false;
        this.toastr.error('An error occurred during the upload', 'Error');
      }
    );
  }

  uploadAttachments(item_id: any, files: any[]) {
    this.loading = true;
    this.errors = []; // Clear error

    // Check if there are files and if they are valid
    if (files.length === 0 || !this.isValidFiles(files)) {
      this.loading = false;
      return;
    }

    const formData = new FormData(); // Initialize FormData object

    // Append each file to the FormData object
    for (let j = 0; j < files.length; j++) {
      formData.append("files", files[j], files[j].name);
    }

    // Display formData for debugging purposes
    console.log("FormData:", formData);
    let url = "";
    url = 'uploadAttachment/' + this.type + '/' + item_id;
    // if(this.type == "items")
    //   {
    //     url = 'uploadAttachment/items/'+item_id;
    //   }
    //   else if(this.type == "businesspartner"){
    //     url = 'uploadAttachment/businesspartner/'+item_id;
    //   }
    //   else if(this.type == "employee"){
    //     url = 'uploadAttachment/employee/'+item_id;
    //   }
    //   else if(this.type == "order_items"){
    //     url = 'uploadAttachment/order/'+item_id;
    //   }

    this.apiService.post(url, formData)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.loading = false;
            this.toastr.success(data.message, 'Success');

            // Clear file input field
            if (this.fileInput) {
              this.fileInput.nativeElement.value = '';
            }


          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }

  private isValidFiles(files) {
    // Check Number of files
    if (files.length > this.maxFiles) {
      this.errors.push("Error: At a time you can upload only " + this.maxFiles + " files");
      return false;
    }
    this.isValidFileExtension(files);
    return this.errors.length === 0;
  }
  private isValidFileExtension(files) {
    // Make array of file extensions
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

  private isValidFileSize(file) {
    var fileSizeinMB = file.size / (1024 * 1000);
    var size = Math.round(fileSizeinMB * 100) / 100; // convert upto 2 decimal place
    if (size > this.maxSize)
      this.errors.push("Error (File Size): " + file.name + ": exceed file size limit of " + this.maxSize + "MB ( " + size + "MB )");
  }

  deleteFile(file_id: any, item_id: any) {



    this.apiService.post('deleteAttachment', { file_id: file_id, item_id: item_id, attach_type: this.type })
      .subscribe(
        data => {
          if (data.status == "success") {
            this.loading = false;
            this.toastr.success(data.message, 'Success');
            if (this.fileInput) {
              this.fileInput.nativeElement.value = '';
            }
            // this.getAll();

          }
          else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }


  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.currency_list = dataList?.currency_list;
          this.tax_groups_list = dataList?.tax_group_list;
          this.output_taxgroup_list = dataList?.output_taxgroup_list;
          this.input_taxgroup_list = dataList?.input_taxgroup_list;
        });
  }


  addNew() {
    const modalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    const modalRef = this.mService.open(EditSetttingComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  }
  addMenuSortingOrder() {
  const modalOptions = {
    keyboard: false,
    size: 'lg'
  };

  const modalRef = this.mService.open(MenuSortOrderComponent, modalOptions);
  modalRef.componentInstance.modalRef = modalRef;
  modalRef.componentInstance.menuSortingOrderFlg = true;
}
  editItem(item: any) {

    const modalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'md'
    };
    const modalRef = this.mService.open(EditSetttingComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.itemId = item;
  }

  getValueType(val): string {
    const value = Number(val);
    return `Value: ${value}, Type: ${typeof value}`;
  }
}
