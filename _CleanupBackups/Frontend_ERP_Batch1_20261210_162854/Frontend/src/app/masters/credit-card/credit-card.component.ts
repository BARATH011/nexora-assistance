import { ChangeDetectorRef, Component, ElementRef, NgZone, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';
 
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';

@Component({
  selector: 'app-credit-card',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './credit-card.component.html',
  styleUrl: './credit-card.component.scss'
})
export class CreditCardComponent {


  loading = false;
  title : any = "Credit Card - Setup";
  returnUrl: string | undefined;
  btnName = "Ok";

  inputs: { id:any,  cc_name: string, gl_account:string, company_id:string, telephone:string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  
  creditcardList: any = [];
  modalRef: any;
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    private modalService : ModalService,
    private apiService : ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    public activeModal: NgbActiveModal,
    private warehouseService: WarehouseService
     ) { }
    
  ngOnInit() {
    this.getAll();
    this.masterService.getDataList().subscribe(dataList => {
      this.inputs = dataList;
    });
  }
  

  getAll()
  {
     this.apiService.get('creditcard')
            .subscribe(
                data => {
                  //  console.log(data.message);
                  this.creditcardList = data.data;
                   this.inputs = data.data;
                   this.inputs.push({id:'',  cc_name: '', gl_account:'', company_id:'', telephone:'' });
                  
                   console.log('this.creditcardList:'+JSON.stringify(this.creditcardList));
                });
  }
  
   

  addInput(model:any) {
    if (model && model.name === "") 
      {
        this.toastr.error("Please enter the name", 'Error');
        return;
      }
    if (!this.inputs) {
      this.inputs = []; // Initialize inputs array if it's not already initialized
    }
   // this.inputs.push({ id: '', name: '' });
    setTimeout(() => { // Use setTimeout to wait for the input field to be rendered
      const inputElements = this.inputFields.toArray();
      const lastInputElement = inputElements[inputElements.length - 1];
      if (lastInputElement) {
        lastInputElement.nativeElement.focus(); // Focus the last input field
      }
    });
     console.log("model:", model);
    if (model && model.id === "") 
    {
      this.saveItem(model);
    }
    else{
      this.updateItem(model);
    }
  }

  onInputChange(event: any, index: number, field:string) {
    this.inputs[index][field] = event.target.value;
  }

  saveItem(model: any){
    
    this.apiService.post('creditcard/add', model)
    .subscribe(
        data => {
          if(data.status == "success")
          {    
            this.toastr.success(data.message, 'Success');
           // this.getAll();
           this.creditcardList = data.data;
           this.inputs = data.data;
           this.inputs.push({id:'',  cc_name: '', gl_account:'', company_id:'', telephone:'' });
                  
          //this.modalService.close();
          console.log(' this.creditcardLit-insert---:',  this.creditcardList)
         
          }
          else{
            this.toastr.success(data.message, 'Error');
          }
        });
     
   }

   updateItem(model: any){
     
    let itemId = model.id;
    this.apiService.post('creditcard/update/'+itemId, model)
    .subscribe(
        data => {
          if(data.status == "success")
          {    
            this.toastr.success(data.message, 'Success');
            this.creditcardList = data.data;
           this.inputs = data.data;
           this.inputs.push({id:'',  cc_name: '', gl_account:'', company_id:'', telephone:'' });
                  
           console.log(' this.creditcardLit-update---:',  this.creditcardList)
           //this.getAll();
           this.cdr.detectChanges();
          // console.log('this.branchList:'+JSON.stringify(this.branchList));
          
           //this.modalService.close();
           
          }else{
            this.toastr.success(data.message, 'Error');
          }
        });
   }
  
   closeModal() {
    this.activeModal.close();
    // Remove objects with empty id and name properties
    this.creditcardList = this.creditcardList.filter((creditcard: { id: any; name: string; }) => creditcard.id !== "" && creditcard.name !== "");

    console.log(' this.creditcardLit----:',  this.creditcardList)
    this.warehouseService.setLocationList(this.creditcardList);
  }

}
