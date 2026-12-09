  import { NgForm, NgModel } from '@angular/forms';
 
import { ChangeDetectorRef, Component, Input, NgZone, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
 
import { ToastrService } from 'ngx-toastr';
import { TreeNode, AccountTreeNode } from 'src/app/_interface/tree-node';
import { Observable } from 'rxjs';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { MasterdataService } from 'src/app/_services/masterdata.service';
 

@Component({
  selector: 'app-edit-settting',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './edit-settting.component.html',
  styleUrl: './edit-settting.component.scss'
})
export class EditSetttingComponent {
  
    @Input() selectedItems:any[] = [];
    model : any ={ 
      id:'',
      current_name:'',
      type:'',
      url:'',
      is_approval:'0',
      is_serial_no:'0',
     
    };
    loading:any = false;
    title:string = "Edit Menu Settings"
    @Input() itemId:any = '';
    @ViewChild('f') ngForm: NgForm;
    parent_list: any;
    btnName:any = "Update";
    disabled_flg:boolean = true;
    menu_parent_child_list:any = [];
        constructor(
          private route: ActivatedRoute,
          private router: Router,
          private modal: NgbModal,
          private modalService : ModalService,
          private masterService: MasterdataService,
          private apiService : ApiService,
          private cdr: ChangeDetectorRef,
          private zone: NgZone,
          private toastr: ToastrService,
          public activeModal: NgbActiveModal,
           ) { }
          
        ngOnInit() {
          console.log("node_id", this.itemId);
          this.getDropdownData() ;
          
          if(this.itemId != '')
            {
              this.disabled_flg = true;
              this.getById(this.itemId.id);
            }
            else 
            {
              this.disabled_flg =false;
              this.title = "Add Menu"
            }
        }
        changeRadio(event:any){
          let value = event.target.value;
          this.model.category_type = value;
        }
    

        
  getDropdownData() {
    this.apiService.get('settings/getDropdownData')
      .subscribe(data => {
        const dataList = data.data;
        this.menu_parent_child_list = dataList?.menu_parent_child_list || [];
       

      });
  }
  
    getById(node_id:any){
      this.apiService.get('menusettings/'+node_id)
      .subscribe(
          data => {
            //  console.log(data.message);
             this.model = data.data;
             console.log('this.model:'+JSON.stringify(this.model));
          });
    }
   
    changeLevel($event:any){
        let level = $event.target.value;
        level = level - 1;
        this.model.parent_id = "";
       // this.getParentList(level);
    }

    send() {    this.ngForm.onSubmit(undefined); }


    saveFormsubmit(f:NgForm){
         
      let dataModel = this.model;
      console.log("dataModel:",dataModel)
      let itemId = dataModel.id;
    
      if(itemId == "" || itemId == undefined)
        {
          this.saveItem(dataModel);
        }
        else 
        {
          
          this.updateItem(dataModel);
        }
    }
  
    saveItem(model: any){
    
      this.apiService.post('menusettings/add', model)
      .subscribe(
          data => {
            if(data.status == "success")
            {    
              this.toastr.success(data.message, 'Success');
               this.masterService.setDataList(data.data);
              this.modalService.close();
              this.activeModal.close();
            }
            else{
              this.toastr.success(data.message, 'Error');
            }
          });
       
     }
    
     updateItem(model: any){
       
      let itemId = model.id;
      this.apiService.post('menusettings/update/'+itemId, model)
      .subscribe(
          data => {
            if(data.status == "success")
            {    
              this.toastr.success(data.message, 'Success');
            //  this.treeData = data.data;
             this.masterService.setDataList(data.data);
              this.modalService.close();
             this.activeModal.close();
            //  setTimeout(() => {
                 
            //   location.reload();
              
            // }, 2000);
            }else{
              this.toastr.success(data.message, 'Error');
            }
          });
     }
  
     resetForm() {
      this.model = { }; 
          this.parent_list = []; // Reset the selectedOption
    }
  }
  