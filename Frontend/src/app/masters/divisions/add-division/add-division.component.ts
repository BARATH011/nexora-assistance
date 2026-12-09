import { ChangeDetectorRef, Component, EventEmitter, Input, NgZone, Output, ViewChild } from '@angular/core';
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
  selector: 'app-add-division',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './add-division.component.html',
  styleUrl: './add-division.component.scss'
})
export class AddDivisionComponent {
 
  title : any = "Add ";
  model: any = { 
    id: "", code:"", name:"", remarks:'', is_active:1
  };
  loading = false;
  returnUrl: string | undefined;
  @Input() openWin : string;
  @Input() branchList: any[];
  @Input() itemId: any = { id: "", code:"", name:"", remarks:'', is_active:1};
  //@Output() save = new EventEmitter<any>();
 // @Output() update = new EventEmitter<any>();
  branchComonent: any;
  btnName = "Save";
  @ViewChild('f') ngForm: NgForm;
  private menuId = 2148; // The ID for this menu
  public userPermissions: any = {};
  public buttonConfig:any = {};
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService : ModalService,
    private apiService : ApiService,
    
    public activeModal: NgbActiveModal,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
     private userAccessService: UserAccessService
    ) { }
    
  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title;
    console.log("branchId:", this.itemId);
    if(this.itemId?.id == "")
      {
        this.title = "Add Division";
        this.btnName = "Save";
      }
      else {
        this.title = "Edit Division";
        this.btnName = "Update";
      }
    this.model = this.itemId ;
  }

  send() {    this.ngForm.onSubmit(undefined); }

  saveFormsubmit(f:NgForm) {
    let dataModel = this.model;
          console.log("dataModel:",dataModel)
          let itemId = this.model.id;
      if(itemId == "")
        {
          this.saveDivision(dataModel);
        }
        else 
        {
           
          this.updateDivision(dataModel);
        }
         
        
 }

 saveDivision(model: any){
   
  this.apiService.post('divisions/add',  model)
  .subscribe(
      data => {
        if(data.status == "success")
        {    
          this.toastr.success(data.message, 'Success');
         // this.getDivision();
      //   this.branchList = data.data;
         this.masterService.setDataList(data.data);
        // this.cdr.detectChanges();
       //  console.log('this.branchList:'+JSON.stringify(this.branchList));
      // this.modalService.close();
      //this.modl.componentInstance.openWin = "busiesspartner"; 
      //console.log("this.openWin:", this.openWin);
      if(this.openWin == "busiesspartner")
        {
          this.model.close();
        }
        else{
          this.modalService.close();
        }
       
        }
        else{
          this.toastr.error(data.message, 'Error');
        }
      });
    
 }

 updateDivision(model: any){
   
  let itemId = model.id;
  this.apiService.post('divisions/update/'+itemId, model)
  .subscribe(
      data => {
        
        if(data.status == "success")
        {    
          this.toastr.success(data.message, 'Success');
         //this.branchList = data.data;
         //this.get();
        // this.cdr.detectChanges();
         this.masterService.setDataList(data.data);
         this.modalService.close();
         
        }else{
          this.toastr.error(data.message, 'Error');
        }
      });
 }
  

}
