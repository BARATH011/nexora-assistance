import { Component, ElementRef, OnInit, ViewChild, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ModalService } from 'src/app/_services/modal.service';
import { DattaConfig } from 'src/app/app-config';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { UploadService } from './upload/service'
import { UserAccessService } from 'src/app/_services/user-access.service';
import { ChangepasswordComponent } from 'src/app/settings/changepassword/changepassword.component';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss'] // Note the change from styleUrl to styleUrls
})
export class ProfileComponent implements OnInit {

  errors: any = [];
  model: any = {};
  avatarUrl: string = '';
  loading = false;
  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('fileSign') fileSign!: ElementRef;

  selectedFile: File | null = null;
  public buttonConfig: any = {};
  public userPermissions: any = {};
  // private menuId = 15; // The ID for this menu
  modalRef: any;
  file: any; // Add the file property
  settingsData: any;
  logo_flg: boolean = false;
  fileUrl = DattaConfig.fileUrl;
  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5; // 5MB
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private apiService: ApiService,
    private toastr: ToastrService,
    private mService: NgbModal,
    private uploadService: UploadService,
    private userAccessService: UserAccessService,
    private modalService: ModalService,
  ) { }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    console.log(this.userPermissions);
    this.configureButtons();

    this.getprofiledata();
    //this.getAll();
  }


  getAll() {
    this.apiService.get('users')
      .subscribe(
        data => {
          //  console.log(data.message);
          this.settingsData = data.data;
          // console.log('this.dataList:'+JSON.stringify(this.dataList));
        });
  }

  getFilePath(filename) {
    return this.fileUrl + "" + filename;
  }

  configureButtons() {
    console.log(this.userPermissions);
    // Configure the Add New button

    this.buttonConfig = {
      name: 'Change Password',
      class: 'btn-primary',
      onclickevent: () => this.addNew(),

    };

  }

  addNew() {
    this.modalRef = this.modalService.showStaticModal('md', 'Add Item', ChangepasswordComponent);
  }


  getprofiledata() {
    this.apiService.get('users/getprofile')
      .subscribe(
        data => {
          this.model = data.data;
        },
        error => {
          console.error('Error fetching profile data:', error);
          this.toastr.error('Failed to load profile data');
        }
      );
  }



  onFileSelected(event, type: any) {
    const file: File = event.target.files[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/png'];
      if (!allowedTypes.includes(file.type)) {
        alert('Only JPG and PNG files are allowed.');
        this.fileInput.nativeElement.value = '';
        this.selectedFile = null; // Clear the selected file
        return;
      }
      this.selectedFile = file;
      const reader = new FileReader();
      reader.onload = (e: any) => this.file = e.target.result;
      reader.readAsDataURL(file);
      this.uploadAvatar();
    }
  }



  uploadAvatar() {

    this.loading = true;
    this.errors = []; // Clear errors

    const formData = new FormData(); // Initialize FormData object


    if (this.selectedFile) {

      formData.append('file', this.selectedFile);
    }
    let url = `users/uploadimage`;

    // Make the POST request with the FormData
    this.apiService.post(url, formData).subscribe(
      data => {
        this.loading = false;
        if (data.status === 'success') {
          this.toastr.success(data.message, 'Success');
          this.settingsData = data.data;

          // Clear the file input field after successful upload
          if (this.fileInput) {
            this.fileInput.nativeElement.value = '';
            //this.getAll();
            // setTimeout(() => {
            //   location.reload();
            // }, 2000)

            this.logo_flg = false;
          }
        } else {
          this.toastr.error(data.message, 'Error');
        }
      },
      error => {
        this.loading = false;
        this.toastr.error('An error occurred during the upload profile', 'Error');
      }

    );

  }


  onFileSelected1(event, type: any) {
    const file: File = event.target.files[0];
    if (file) {
      if (type == "signature") {
        this.selectedFile = file;
        this.logo_flg = true;
        this.uploadSignature();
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
      this.uploadSignature();
    }


  }

  uploadSignature() {
    this.loading = true;
    this.errors = []; // Clear errors

    const formData = new FormData(); // Initialize FormData object

    // Append the file to the FormData object
    if (this.selectedFile) {
      formData.append("file", this.selectedFile); // Assuming `this.selectedFile` is set to the file object
    }
    // Log formData for debugging purposes

    let url = `users/uploadSignature`;

    // Make the POST request with the FormData
    this.apiService.post(url, formData).subscribe(
      data => {
        this.loading = false;
        if (data.status == "success") {
          this.toastr.success(data.message, 'Success');
          //this.settingsData = data.data;
          // Clear the file input field after successful upload
          if (this.fileSign) {
            this.fileSign.nativeElement.value = '';
            this.getprofiledata();
            //this.getAll();
            // setTimeout(() => {
            //   location.reload();
            // }, 2000)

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

}
