import { ChangeDetectorRef, Component, EventEmitter, Input, NgZone, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { BranchComponent} from 'src/app/masters/branch/branch.component';

@Component({
  selector: 'app-addshipping',
  
  templateUrl: './addshipping.component.html',
  styleUrl: './addshipping.component.scss'
})
export class AddshippingComponent {
 
  title : any = "Add Shipping Type";
  model: any = { 
    id:'',
    name:'',
    website:'',
    is_active:1
  };
  loading = false;
  returnUrl: string | undefined;
  @Input() openWin : string;
  @Input() branchList: any[];
  @Input() itemId: any = {  id:'',  
    name:'',
    website:'',
    is_active:1};
  //@Output() saveBranch = new EventEmitter<any>();
 // @Output() updateBranch = new EventEmitter<any>();
  branchComonent: any;
  btnName = "Save";
  @ViewChild('f') ngForm: NgForm;
   
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService : ModalService,
    private apiService : ApiService,
    private branchComponent: BranchComponent,
    public activeModal: NgbActiveModal,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    ) { }
    
  ngOnInit() {
    console.log("branchId:", this.itemId);
    if(this.itemId?.id == "")
      {
        this.title = "Add Shipping Type";
        this.btnName = "Save";
      }
      else {
        this.title = "Edit Shipping Type";
        this.btnName = "Update";
      }
    this.model = this.itemId ;
  }

  send() {    this.ngForm.onSubmit(undefined); }

  saveBranchFormsubmit(f:NgForm) {
    let dataModel = this.model;
          console.log("dataModel:",dataModel)
          let itemId = this.model.id;
      if(itemId == "")
        {
          this.saveBranch(dataModel);
        }
        else 
        {
           
          this.updateBranch(dataModel);
        }
         
        
 }

 saveBranch(model: any){
   
  this.apiService.post('shippingtype/add', model)
  .subscribe(
      data => {
        if(data.status == "success")
        {    
          this.toastr.success(data.message, 'Success');
         // this.getBranch();
      //   this.branchList = data.data;
         this.masterService.setShippingDataList(data.data);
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

 updateBranch(model: any){
   
  let itemId = model.id;
  this.apiService.post('shippingtype/update/'+itemId, model)
  .subscribe(
      data => {
        
        if(data.status == "success")
        {    
          this.toastr.success(data.message, 'Success');
         //this.branchList = data.data;
         //this.getBranch();
        // this.cdr.detectChanges();
         this.masterService.setShippingDataList(data.data);
         this.modalService.close();
         
        }else{
          this.toastr.error(data.message, 'Error');
        }
      });
 }
  getBranch() {
    throw new Error('Method not implemented.');
  }

}
