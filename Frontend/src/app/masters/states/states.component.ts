import { ChangeDetectorRef, Component, ElementRef, Input, NgZone, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';
 
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';

@Component({
  selector: 'app-states',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './states.component.html',
  styleUrl: './states.component.scss'
})
export class StatesComponent {
 
  @Input() country_id:any;
  inputs: { id:any,  name: string , code:string, country_id:any}[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeFields!:QueryList<ElementRef>;
  loading = false;
  returnUrl: string | undefined;
  locationList: any = [];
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
    // this.masterService.getDataList().subscribe(dataList => {
    //   this.inputs = dataList;
    // });
  }
  

  getAll()
  {
     this.apiService.get('states/country/'+this.country_id)
            .subscribe(
                data => {
                  //  console.log(data.message);
                  this.locationList = data.data;
                   this.inputs = data.data;
                   this.inputs.push({ id: '', name: '', code:'', country_id:this.country_id });
                  
                   console.log('this.locationList:'+JSON.stringify(this.locationList));
                });
  }
  
   

  addInput(model:any) {
    console.log("model:",model);
    if (model && model.code === "") 
      {
        this.toastr.error("Please enter the code", 'Error');
        return;
      }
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

  onInputChange(event: any, index: number) {
    this.inputs[index].name = event.target.value;
  }

  saveItem(model: any){
    
    this.apiService.post('states/add', model)
    .subscribe(
        data => {
          if(data.status == "success")
          {    
            this.toastr.success(data.message, 'Success');
           // this.getAll();
           this.locationList = data.data;
           this.inputs = data.data;
           this.inputs.push({ id: '', name: '', code:'', country_id:this.country_id });
          //this.modalService.close();
          console.log(' this.locationLit-insert---:',  this.locationList)
         
          }
          else{
            this.toastr.success(data.message, 'Error');
          }
        });
     
   }

   updateItem(model: any){
     
    let itemId = model.id;
    this.apiService.post('states/update/'+itemId, model)
    .subscribe(
        data => {
          if(data.status == "success")
          {    
            this.toastr.success(data.message, 'Success');
            this.locationList = data.data;
           this.inputs = data.data;
           this.inputs.push({ id: '', name: '', code:'', country_id:this.country_id });
           console.log(' this.locationLit-update---:',  this.locationList)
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
    this.locationList = this.locationList.filter((location: { id: any; name: string; }) => location.id !== "" && location.name !== "");

    console.log(' this.locationLit----:',  this.locationList)
    this.warehouseService.setStateList(this.locationList);
  }

}
