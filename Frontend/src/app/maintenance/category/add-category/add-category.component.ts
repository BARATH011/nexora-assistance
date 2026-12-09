import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
  import { NgForm } from '@angular/forms';
  import { ActivatedRoute, Router } from '@angular/router';
  import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
  import { ToastrService } from 'ngx-toastr';
  import { ApiService } from 'src/app/_services/api.service';
  import { MasterdataService } from 'src/app/_services/masterdata.service';
  import { ModalService } from 'src/app/_services/modal.service';
  import { UserAccessService } from 'src/app/_services/user-access.service';
  import { SharedModule } from 'src/app/theme/shared/shared.module';
@Component({
  selector: 'app-add-category',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-category.component.html',
  styleUrl: './add-category.component.scss'
})
export class AddCategoryComponent {
  
    
    
      title : any = "Add Currency";
      model: any = { 
        type_id:'',
        name:'',
        remarks:'',
        is_active:"1"
      };
      btnName = "Save";
      loading = false;
      returnUrl: string | undefined;
      @Input() branchList: any[];
      @Input() itemId: any = {  type_id:'',
        name:'',
        remarks:'',
        is_active:"1"};
      
      branchComonent: any;
      @ViewChild('f') ngForm: NgForm;
      private menuId = 130; // The ID for this menu
      public userPermissions: any = {};
      type_list:any =[
        // {id:1, name:'MC - Machine'},
        // {id:2, name:'EQ - Equipment'},
        // {id:3, name:'IN - Instrument'},
        // {id:4, name:'VH - Vehicle'}
      ]
      constructor(
        private route: ActivatedRoute,
        private router: Router,
        private modalService : ModalService,
        private apiService : ApiService,
        
        private toastr: ToastrService,
        private masterService: MasterdataService,
         
        public activeModal: NgbActiveModal,
      private userAccessService: UserAccessService
        ) { }
        
      ngOnInit() {
        this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
        this.title = this.userPermissions.title;
    
        console.log("branchId:", this.itemId);
        if(this.itemId?.id == "")
          {
            this.title = "Add "+this.title;
            this.btnName = "Save";
          }
          else {
            this.title = "Edit "+this.title;
            this.btnName = "Update";
          }
        this.model = this.itemId ;
        this.getDropdownData();
      }

      getDropdownData() {
        this.apiService.get('common/getDropdownData')
          .subscribe(
            data => {
              //  console.log(data.message);
              var dataList = data.data;
            this.type_list = dataList?.type_list;
              
            });
      }

      send() {    this.ngForm.onSubmit(undefined); }
      saveBranchFormsubmit(f:NgForm) {
        let dataModel = this.model;
              console.log("dataModel:",dataModel)
              let itemId = this.model.id;
          if(itemId == "")
            {
              this.saveItem(dataModel);
            }
            else 
            {
               
              this.updateItem(dataModel);
            }
             
            
     }
  
     saveItem(model: any){
      
      this.apiService.post('vehiclecategory/add', model)
      .subscribe(
          data => {
            if(data.status == "success")
            {    
              this.toastr.success(data.message, 'Success');
              this.masterService.setVCategoryDataList(data.data);
              //this.modalService.close();
              this.activeModal.close();
            }
            else{
              this.toastr.error(data.message, 'Error');
            }
          });
       
     }
    
     updateItem(model: any){
       
      let itemId = model.id;
      this.apiService.post('vehiclecategory/update/'+itemId, model)
      .subscribe(
          data => {
            if(data.status == "success")
            {    
              this.toastr.success(data.message, 'Success');
              this.masterService.setVCategoryDataList(data.data);
              //this.modalService.close();
              this.activeModal.close();
            }else{
              this.toastr.error(data.message, 'Error');
            }
          });
     }
    } 
    