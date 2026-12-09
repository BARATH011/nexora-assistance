import { Component, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';




@Component({
  selector: 'app-changepassword',
  //standalone: true,
  //imports: [],
  templateUrl: './changepassword.component.html',
  styleUrl: './changepassword.component.scss'
})
export class ChangepasswordComponent {
  
    settingsData: any = { old_password: '', new_password: '', password: '' };
    loading: boolean = false;
    errors: any = [];
    title : any = "Change Password";
    btnName:any = "Save";
    @ViewChild('f') ngForm: NgForm;


    passwordFieldType: string = 'password';
    passwordFieldType1: string = 'password';
    passwordFieldType2: string = 'password';

    passwordToggleIcon: string = 'fa fa-eye'
     passwordToggleIcon1: string = 'fa fa-eye'
     passwordToggleIcon2: string = 'fa fa-eye'

  constructor(private apiService: ApiService, private toastr: ToastrService) {}

  togglePasswordVisibility() {
    if (this.passwordFieldType === 'password') {
      this.passwordFieldType = 'text';
      this.passwordToggleIcon = 'fa fa-eye-slash';
    } else {
      this.passwordFieldType = 'password';
      this.passwordToggleIcon = 'fa fa-eye';
    }
  
  }
  togglePasswordVisibility1() {
    if (this.passwordFieldType1 === 'password') {
      this.passwordFieldType1 = 'text';
      this.passwordToggleIcon1 = 'fa fa-eye-slash';
    } else {
      this.passwordFieldType1 = 'password';
      this.passwordToggleIcon1 = 'fa fa-eye';
    }
  
  }

  togglePasswordVisibility2() {
    if (this.passwordFieldType2 === 'password') {
      this.passwordFieldType2 = 'text';
      this.passwordToggleIcon2 = 'fa fa-eye-slash';
    } else {
      this.passwordFieldType2 = 'password';
      this.passwordToggleIcon2 = 'fa fa-eye';
    }
  
  }
  onBlurMethod(){
   

  //  console.log(old_password)
    let old_password = this.settingsData.old_password;
    //console.log(old_password)
    let url = `users/chkpassword`;


    /*this.apiService.post('users/chkpassword')
      .subscribe(
        data => {
          
          var dataList = data.data;
          this.settingsData.old_password = dataList?.old_password;
         
        });

        */

        

    this.apiService.post(url, { old_password }).subscribe(
      data => {
        this.loading = false;
        if (data.status === "success") {
          this.toastr.success(data.message, 'Old Password Mathed');
         // this.settingsData = data.data;
        } else {
          this.toastr.error(data.message, 'Error');
        }
      },
      error => {
        this.loading = false;
        this.toastr.error('Old Password is not Matched', 'Error');
        this.errors = error;
      }
     
    ); 
      
  }

  send() {    this.ngForm.onSubmit(undefined); }
  updateFormPassword() {
  //alert(this.settingsData)
    if (this.settingsData.new_password !== this.settingsData.password) {
      this.toastr.error('Passwords do not match', 'Error');
      return;
    }


    this.loading = true;
    this.errors = []; // Clear errors
  
    const formData = new FormData(); // Initialize FormData object
    
    console.log("this.settingsData:", this.settingsData);

    formData.append("old_password", this.settingsData.old_password);
    formData.append("password", this.settingsData.password);

    console.log("FormData:", formData);
    let old_password = this.settingsData.old_password;
    let new_password = this.settingsData.new_password;
    let password = this.settingsData.password;
    
    //const { old_password, new_password, password } = this.settingsData;

    let url = `users/changepassword`;
    this.apiService.post(url, { old_password, new_password, password }).subscribe(
      data => {
        this.loading = false;
        if (data.status === "success") {
          this.toastr.success(data.message, 'Success');
         // this.settingsData = data.data;
        } else {
          this.toastr.error(data.message, 'Error');
        }
      },
      error => {
        this.loading = false;
        this.toastr.error('An error occurred while updating the password', 'Error');
        this.errors = error;
      }
    );
  }
    

}
