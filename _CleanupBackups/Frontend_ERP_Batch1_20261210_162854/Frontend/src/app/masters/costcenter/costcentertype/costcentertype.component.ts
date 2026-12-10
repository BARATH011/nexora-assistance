
import { ChangeDetectorRef, Component, ElementRef, NgZone, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { CommonModule } from '@angular/common';
import { ToastrService } from 'ngx-toastr';
 
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';

@Component({
  selector: 'app-costcentertype',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './costcentertype.component.html',
  styleUrl: './costcentertype.component.scss'
})
export class CostcentertypeComponent {
  
    inputs: { id:any,  name: string, code:string }[] = [];
    @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
    @ViewChildren('inputCodeField') inputCodeField!: QueryList<ElementRef>;
    loading = false;
    returnUrl: string | undefined;
    positionList: any = [];
    modalRef: any;
    title:any = "Cost Center Type";
    btnName:any = "Ok";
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
       this.apiService.get('costcenter_type')
              .subscribe(
                  data => {
                    //  console.log(data.message);
                    this.positionList = data.data;
                     this.inputs = data.data;
                     this.inputs.push({ id: '', name: '', code:'' });
                    
                     //console.log('this.positionList:'+JSON.stringify(this.positionList));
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
      if(field == "name")
        this.inputs[index].name = event.target.value;
      else if(field == "code")
        this.inputs[index].code = event.target.value;
    }
  
    saveItem(model: any){
      
      this.apiService.post('costcenter_type/add', model)
      .subscribe(
          data => {
            if(data.status == "success")
            {    
              this.toastr.success(data.message, 'Success');
             // this.getAll();
             this.positionList = data.data;
             this.inputs = data.data;
             this.inputs.push({ id: '', name: '', code:'' });
            //this.modalService.close();
           // console.log(' this.locationLit-insert---:',  this.positionList)
           
            }
            else{
              this.toastr.success(data.message, 'Error');
            }
          });
       
     }
  
     updateItem(model: any){
       
      let itemId = model.id;
      this.apiService.post('costcenter_type/update/'+itemId, model)
      .subscribe(
          data => {
            if(data.status == "success")
            {    
              this.toastr.success(data.message, 'Success');
              this.positionList = data.data;
             this.inputs = data.data;
             this.inputs.push({ id: '', name: '', code:'' });
            // console.log(' this.locationLit-update---:',  this.positionList)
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
      this.positionList = this.positionList.filter((location: { id: any; name: string; }) => location.id !== "" && location.name !== "");
  
     // console.log(' this.positionList----:',  this.positionList)
      this.warehouseService.setCostcentertypeList(this.positionList);
    }
  
  }
  
  