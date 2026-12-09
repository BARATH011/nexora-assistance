import { ChangeDetectorRef, Component, EventEmitter, Input, NgZone, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { PaymenttermsComponent } from '../paymentterms.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';


@Component({
  selector: 'app-addpayterms',
  
  templateUrl: './addpayterms.component.html',
  styleUrl: './addpayterms.component.scss'
})
export class AddpaytermsComponent {

  loading = false;
  title : any = "Add Payment Term";
  returnUrl: string | undefined;
  btnName = "Save";
  
  model: any = { 
      no_of_days: null,
      payment_term_type:'Days'
  };
  @ViewChild('f') ngForm: NgForm;
  @Input() openWin : string;
  @Input() branchList: any[];
  @Input() itemId: any = { id: "", branch_code:"", branch_name:""};
   
  branchComonent: any;

  duedate_basedon_list : any = [
    {id: "Posting Date", name: "Posting Date"},
    {id: "System Date", name: "System Date"},
    {id: "Document Date", name: "Document Date"}
  ];
  startfrom_list : any = [
    {id: "Month End", name: "Month End"},
    {id: "Half Month", name: "Half Month"},
    {id: "Month Start", name: "Month Start"},
  ];
  incoming_payment_list : any = [
    {id: "No", name: "No"},
    {id: "Cash", name: "Cash"},
    {id: "Checks", name: "Checks"},
    {id: "Credit", name: "Credit"},
    {id: "Bank Transfer", name: "Bank Transfer"},
  ];

  cash_discount_list : any = [
    {id: "1", name: "Test 1"},
    {id: "2", name: "test2"},
    {id: "3", name: "test3"},
   
  ];
  price_list : any = [
    {id: "1", name: "Test 1"},
    {id: "2", name: "test2"},
    {id: "3", name: "test3"},
   
  ];
  dataList: any =[];
 
  
   
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService : ModalService,
    private apiService : ApiService,
    private parentComponent: PaymenttermsComponent,
    private masterService: MasterdataService,
    private warehouseService: WarehouseService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService
    ) { }
    
  ngOnInit() {
    console.log("branchId:", this.itemId);
    if(this.itemId?.id == "")
      {
        this.title = "Add Payment Term";
      }
      else {
        this.title = "Edit Payment Term";
      }
    this.model = this.itemId ;
  }
  send() {    this.ngForm.onSubmit(undefined); }
  saveFormsubmit(f:NgForm) {
    let dataModel = this.model;
        //  console.log("dataModel:",dataModel)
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
   
  this.apiService.post('paymentterms/add', model)
  .subscribe(
      data => {
        if(data.status == "success")
        {    
          this.toastr.success(data.message, 'Success');
         // this.getAll();
         this.dataList = data.data;
         this.cdr.detectChanges();
      //   console.log('this.dataList:'+JSON.stringify(this.dataList));
      
        //this.masterService.setDataList(data.data);
          this.warehouseService.setPaymenttermList(data.data);
         
          this.modalService.close();
        }
        else{
          this.toastr.error(data.message, 'Error');
        }
      });
   
 }

 updateItem(model: any){
   
  let itemId = model.id;
  this.apiService.post('paymentterms/update/'+itemId, model)
  .subscribe(
      data => {
        if(data.status == "success")
        {    
          this.toastr.success(data.message, 'Success');
         //this.branchList = data.data;
         //this.masterService.setDataList(data.data);
         //this.getAll();
        // this.cdr.detectChanges();
        // console.log('this.branchList:'+JSON.stringify(this.branchList));
        this.warehouseService.setPaymenttermList(data.data);
         this.modalService.close();
         
        }else{
          this.toastr.error(data.message, 'Error');
        }
      });
 }
 
}
