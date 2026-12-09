import { Component } from '@angular/core';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { EditUseraccessComponent } from './edit-useraccess/edit-useraccess.component';
import { ModalService } from 'src/app/_services/modal.service';

@Component({
  selector: 'app-user-access-settings',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './user-access-settings.component.html',
  styleUrl: './user-access-settings.component.scss'
})
export class UserAccessSettingsComponent {
  menuAccess: any;
  rowBtnConfig = [
    {
      name: 'Edit Menu Access',
      class: 'btn-primary',
      onclick: (item: any) => this.editItem(item)
    }
  ];
  tableHeaders = [
    // {key:'id', display:'#' },
    {key:'code', display:'User Code'},
    {key:'name', display:'User Name' },
    {key:'email', display:'Email' },
   

  ];
  usersList: any;
  modalRef: any;
  constructor(
   
    private apiService: ApiService,
    private modalService : ModalService,
  ) {
   
  }

  ngOnInit() {
    this.getUserList();
    
  }
  getUserList(){
    this.apiService.get('users').subscribe(
      (data: any) => {
        this.usersList = data.data;
       // console.log("this.navigation:", data.data);
      },
      (error) => {
        console.error("Error fetching menu data", error);
      }
    );
  }
  getMenuList()
  {
    this.apiService.get('menusettings/getAll').subscribe(
      (data: any) => {
        this.menuAccess = data.data;
       // console.log("this.navigation:", data.data);
      },
      (error) => {
        console.error("Error fetching menu data", error);
      }
    );
  }

  editItem(item: any){
    this.modalRef =  this.modalService.showStaticModal('xl','Edit Item', EditUseraccessComponent);
    this.modalRef.componentInstance.itemId = item; 
  }
}
