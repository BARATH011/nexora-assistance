import { Component, OnInit, ElementRef, Input, ViewChild } from '@angular/core';

import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { WarehouseService } from 'src/app/_services/warehouse.service';
import { StatesComponent } from '../../states/states.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { DattaConfig } from 'src/app/app-config';

import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { QuillEditorComponent } from 'ngx-quill';

@Component({
  selector: 'app-add-company',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './add-company.component.html',
  styleUrl: './add-company.component.scss'
})
export class AddCompanyComponent implements OnInit {

  editorModules = {
    toolbar: [
      ['bold', 'italic', 'underline'],        // toggled buttons
      [{ 'header': 1 }, { 'header': 2 }],     // custom button values
      [{ 'list': 'ordered' }, { 'list': 'bullet' }],
      [{ 'script': 'sub' }, { 'script': 'super' }],    // superscript/subscript
      [{ 'indent': '-1' }, { 'indent': '+1' }],        // outdent/indent
      [{ 'direction': 'rtl' }],               // text direction

      [{ 'size': ['small', false, 'large', 'huge'] }],  // custom dropdown
      [{ 'header': [1, 2, 3, 4, 5, 6, false] }],

      [{ 'color': [] }, { 'background': [] }],          // dropdown with defaults from theme
      [{ 'font': [] }],
      [{ 'align': [] }],

      ['clean']                                         // remove formatting button
    ]
  };

  activeTab: string = 'general';
  state_list: any;
  country_list: any;
  company = {
    companyName: 'ERPTest',
    address: 'UNITED KINGDOM',
    country: 'United Kingdom'
  };
  model: any = { terms_condition :''};
  loading: boolean = false;
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  btnName = "Save";
  @ViewChild('f') ngForm: NgForm;
  title: any;


  selectedFile: File;
  selectedHeaderFile: string | Blob;
  selectedFooterFile: string | Blob;
  footer_flg: boolean = false;
  header_flg: boolean = false;
  logo_flg: boolean = false;
  fileUrl = DattaConfig.fileUrl;
  errors: Array<string> = [];
  selectedFiles: { [key: string]: File } = {};
  @ViewChild('fileInput') fileInput!: ElementRef;




  private menuId = 10; // The ID for this menu
  public userPermissions: any = {};
  public buttonConfig: any = {};
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private masterService: MasterdataService,
    private apiService: ApiService,
    private formBuilder: FormBuilder,
    private toastr: ToastrService,
    private mService: NgbModal,
    public activeModal: NgbActiveModal,
    private warehouseService: WarehouseService,
    private userAccessService: UserAccessService,
  ) { }





  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title;
    if (this.itemId) {
      this.getItemData(this.itemId);
    }
    this.getDropdownData();
    setTimeout(() => {
      this.selectCountry(this.model.country_id, 'state_id');

    }, 2000);

    this.warehouseService.getStateList().subscribe(dataList => {
      this.state_list = dataList;
      console.log("state_list:", this.state_list);
    });

    //alert(this.itemId);
  }

  getItemData(item_id) {
    this.apiService.get('company/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          //this.model.selected_whse = [];
        }
      );
  }

  onFileSelected(event, type: any) {
    const file: File = event.target.files[0];
    if (file) {
      if (type == "pdf_header") {
        this.selectedHeaderFile = file;
        this.header_flg = true;
      }
      else if (type == "pdf_footer") {
        this.selectedFooterFile = file
        this.footer_flg = true;
      }
    }
  }


  getFilePath(filename:any) {
    return this.fileUrl + "" + filename;
  }

  send() { this.ngForm.onSubmit(undefined); }

  validatePAN(pan: string): boolean {
    if (!pan) return false;
    // PAN: Maximum 10 characters, alphanumeric
    const panRegex = /^[A-Za-z0-9]{1,10}$/;
    return panRegex.test(pan.toUpperCase());
  }

  validateGST(gst: string): boolean {
    if (!gst) return false;
    // GST: Maximum 15 characters, alphanumeric
    const gstRegex = /^[0-9A-Za-z]{1,15}$/;
    return gstRegex.test(gst);
  }

  validateIndianPAN(pan: string): boolean {
    if (!pan) return false;
   
    if (pan.length === 10) {
      const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
      return panRegex.test(pan.toUpperCase());
    }
   
    return /^[A-Za-z0-9]+$/.test(pan);
  }
  saveFormsubmit(f: NgForm) {

       if (this.model.pan_no) {
      this.model.pan_no = this.model.pan_no.trim().toUpperCase();
    }
    if (this.model.vat_no) {
      this.model.vat_no = this.model.vat_no.trim().toUpperCase();
    }

    if (this.model.pan_no && !this.validatePAN(this.model.pan_no)) {
      this.toastr.error('Invalid PAN number format. PAN must be maximum 10 alphanumeric characters', 'Validation Error');
      return;
    }

    if (this.model.vat_no && !this.validateGST(this.model.vat_no)) {
      this.toastr.error('Invalid GST number format. GST must be maximum 15 alphanumeric characters', 'Validation Error');
      return;
    }

    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = this.model.id;
    if (itemId == "") {
      this.saveCompany(dataModel);
    }
    else {

      this.saveCompany(dataModel);
    }


  }

  saveCompany(dataModel) {


    this.apiService.post('company/add', dataModel)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            // this.getAll();
            this.masterService.setDataList(data.data);
            this.activeModal.close();

          }
          else {
            this.toastr.success(data.message, 'Error');
          }
        });



  }

  updateCompany(dataModel) {



    let itemId = dataModel.id;
    this.apiService.post('company/update/' + itemId, dataModel)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            // this.getAll();
            this.masterService.setDataList(data.data);
            this.activeModal.close();
          }
          else {
            this.toastr.success(data.message, 'Error');
          }
        });



  }





  savePDFSetting(){



    //alert(this.itemId);
    this.model.itemId = this.itemId;
    this.loading = true;
    this.errors = []; // Clear errors

    const formData = new FormData(); // Initialize FormData object

    // Append the file to the FormData object
    formData.append("pdf_header_file", this.selectedHeaderFile); // Assuming `this.selectedFile` is the file object
    formData.append("pdf_footer_file", this.selectedFooterFile);
    // Append additional data to the FormData object



    formData.append("terms_condition", this.model.terms_condition);



    formData.append("itemId", this.model.itemId);


    // Log formData for debugging purposes
   // console.log("FormData:", formData);

     // Log formData for debugging purposes
  //console.log("FormData terms_condition:", htmlContent);
  console.log("FormData itemId:", this.model.itemId);

    let url = `company/updatePDFSetting`;

    // Make the POST request with the FormData
    this.apiService.post(url, formData).subscribe(
      data => {
        this.loading = false;
       // alert(JSON.stringify(data.status));
        if (data.status == "success") {
          this.toastr.success(data.message, 'Success');
          this.model = data.data;
          this.activeModal.close();
          // Clear the file input field after successful upload
          //if (this.fileInput) {
          //  this.fileInput.nativeElement.value = '';
         // }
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

  selectCountry(country_id: any, state_id: any) {
    const selectedCountry = this.country_list.find(country => country.id == country_id);
    this.state_list = selectedCountry ? selectedCountry.state_list : [];
  }


  getDropdownData() {
    this.apiService.get('warehouses/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.country_list = dataList?.country_list;

        });
  }

  openAddStatesModal(country_id: any): void {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false
    };

    const modalRef = this.mService.open(StatesComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.country_id = country_id;

  }

}
