import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';
 
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { AdditemComponent } from '../../items/additem/additem.component';
import { AddempComponent } from '../addemp/addemp.component';
 
@Component({
  selector: 'app-findemp',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './findemp.component.html',
  styleUrl: './findemp.component.scss'
})
export class FindempComponent {
  tableHeaders = [ 
    // {key:'id', display:'#' },
    {key:'first_name', display:'First Name'},
    {key:'last_name', display:'Last Name'},
    {key:'emp_no', display:'Emp No' },
    //{key:'description', display:'Description' },
    
    //{key:'status', display:'Status'},
  ];

  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseWhse(item)
    }
  ];
   
  loading = false;
  title : any = "Find Employees";
  returnUrl: string | undefined;
  btnName = "Ok";
  
  model: any = { 
    
  };
    @Input() country_id:any;
    @Input() method:any = 'AllUser';
    @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
    inputs: { id:any,  first_name: string , last_name:string, emp_no:string}[] = [];
    @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
    @ViewChildren('inputCodeField') inputCodeFields!:QueryList<ElementRef>;
    
    locationList: any = [];
    modalRef: any;
    search:any;
    filteredWarehouses: any[];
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
      private warehouseService: WarehouseService,
      private additemComponent : AdditemComponent
       ) { 
        this.filteredWarehouses = this.inputs;
       }
      
    ngOnInit() {
       console.log('FindempComponent method:', this.method);  
      if(this.method == "AllUser") {
        this.getAll();
      } else if(this.method == "AllEmployee") {
        this.getAllEmployee();
      } else if(this.method == "Tele Caller") {
        this.getTeleCallers();
      } else if (this.method == "Engineer") {      // ADD THIS BRANCH
    this.getEngineers();
  } else if (this.method == "Team_lead") {      // ADD THIS BRANCH
    this.getTeam_Lead();
  }
      // this.masterService.getDataList().subscribe(dataList => {
      //   this.filteredWarehouses = dataList;
      // });
    }
    
    // filterWarehouses() {
    //   this.filteredWarehouses = this.inputs.filter(warehouse =>
    //     warehouse.first_name.toLowerCase().includes(this.search.toLowerCase())  ||
    //     warehouse.last_name.toLowerCase().includes(this.search.toLowerCase()) ||
    //     warehouse.emp_no.toLowerCase().includes(this.search.toLowerCase())
    //   );
  // }
  filterWarehouses() {
  if (!this.search || this.search.trim() === '') {
    this.filteredWarehouses = this.inputs;
    return;
  }
  const searchLower = this.search.toLowerCase();
  this.filteredWarehouses = this.inputs.filter(warehouse => {
    const firstName = warehouse.first_name?.toLowerCase() || '';
    const lastName = warehouse.last_name?.toLowerCase() || '';
    const empNo = warehouse.emp_no?.toLowerCase() || '';   // ← null-safe
    return firstName.includes(searchLower) ||
           lastName.includes(searchLower) ||
           empNo.includes(searchLower);
  });
}
  
    // getAll()
    // {
    //    this.apiService.get('employees/getUsers')
    //           .subscribe(
    //               data => {
    //                 //  console.log(data.message);
    //                  this.filteredWarehouses = data.data;
                   
    //               });
  // }

  getAll() {
  const cacheBuster = new Date().getTime();
  this.apiService.get(`employees/getUsers?_=${cacheBuster}`)
    .subscribe(
      data => {
        this.inputs = data.data;
        this.filteredWarehouses = data.data;
      },
      error => {
        console.error('Error fetching employees:', error);
        this.toastr.error('Failed to load employees');
      }
    );
}

    // getAllEmployee(){
    //   this.apiService.get('employees')
    //   .subscribe(
    //       data => {
    //         //  console.log(data.message);
    //          this.filteredWarehouses = data.data;
             
    //       });
  // }
  getAllEmployee() {
  const cacheBuster = new Date().getTime();
  this.apiService.get(`employees?_=${cacheBuster}`)
    .subscribe(
      data => {
        this.inputs = data.data;              // ← also store in inputs
        this.filteredWarehouses = data.data;
      },
      error => {
        console.error('Error fetching employees:', error);
        this.toastr.error('Failed to load employees');
      }
    );
}

    getTeleCallers() {
  this.apiService.get('employees/telecallers')
    .subscribe(
      data => {
        this.filteredWarehouses = data.data;
      },
      error => {
        console.error('Error fetching tele callers:', error);
        this.toastr.error('Failed to load tele callers');
      }
    );
}

   getEngineers() {
  this.apiService.get('employees/Engineers')
    .subscribe(
      data => {
         this.inputs = data.data; 
        this.filteredWarehouses = data.data;
      },
      error => {
        console.error('Error fetching Engineers:', error);
        this.toastr.error('Failed to load Engineers');
      }
    );
}

   getTeam_Lead() {
  this.apiService.get('employees/HOD')
    .subscribe(
      data => {
         this.inputs = data.data; 
        this.filteredWarehouses = data.data;
      },
      error => {
        console.error('Error fetching Team Leads:', error);
        this.toastr.error('Failed to load Team Leads');
      }
    );
}
    
    chooseWhse(model:any){
     // this.additemComponent.selectedWarehouse(model);
     this.selectedWarehouse.emit(model);
      console.log("model",model);
      this.activeModal.close();
    }
  
     
  
    openAddWhseModal(){
      const modalOptions: NgbModalOptions = {
        //backdrop: 'static',
        keyboard: false,
        size:'xl'
      };
    
      const modalRef = this.modal.open(AddempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.modelType = 'Model';
     // const modalRef =  this.modalService.showStaticModal('lg','Add Item', AddwarehouseComponent);
      // modalRef.componentInstance.filteredWarehouses.subscribe((warehouse: any) => {
      //   this.getAll();
      // });
    }
    
     closeModal() {
      this.activeModal.close();
      // Remove objects with empty id and name properties
      //this.locationList = this.locationList.filter((location: { id: any; name: string; }) => location.id !== "" && location.name !== "");
  
      //console.log(' this.locationLit----:',  this.locationList)
     // this.warehouseService.setStateList(this.locationList);
    }
  
  }
  