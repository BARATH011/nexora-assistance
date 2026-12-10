import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';
 
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { AddrequestComponent } from '../addrequest/addrequest.component';


 

@Component({
selector: 'app-findrequest',
standalone:true,
  imports:[SharedModule],
templateUrl: './findrequest.component.html',
styleUrl: './findrequest.component.scss'
})
export class FindrequestComponent {


tableHeaders = [ 
  // {key:'id', display:'#' },
  {key:'request_no', display:'Request No'},
  {key:'name', display:'Supplier Name' },
  {key:'document_date', display:'Document Date', format:'dateFormat'},
  {key:'status', display:'Status'},
];

buttonConfig = [
  // {
  //   name: 'Choose',
  //   class: 'btn-primary',
  //   onclick: (item: any) => this.chooseWhse(item)
  // }
];
// multiSelectConfig = [
//     {
//       name: 'Choose',
//       class: 'btn-primary',
//       onclick: () => this.chooseWhse()
//     }
//   ];
        @Input() indent_type:any;
        @Input() vendor_id:any;
        @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
        inputs: { id:any,  first_name: string , last_name:string, emp_no:string}[] = [];
        @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
        @ViewChildren('inputCodeField') inputCodeFields!:QueryList<ElementRef>;
        loading = false;
title : any = "Find Material Transfer Request";
returnUrl: string | undefined;
btnName = "Choose";

        locationList: any = [];
        modalRef: any;
        search:any;
        filteredWarehouses: any[];
        selectedItems: number[] = [];
        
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
          
           ) { 
            this.filteredWarehouses = this.inputs;
           }
          
        ngOnInit() {
          console.log('vendor_id:',this.indent_type);
          this.getAll(this.indent_type);
          this.masterService.getDataList().subscribe(dataList => {
            this.filteredWarehouses = dataList;
          });
        }

        handleSelectedItems(selectedItems: any[]): void {
          console.log('Selected Items in Parent Component:', selectedItems);
          // Handle selected items as needed
          this.selectedItems = selectedItems;
         
        }
        
        filterWarehouses() {
          this.filteredWarehouses = this.inputs.filter(warehouse =>
            warehouse.first_name.toLowerCase().includes(this.search.toLowerCase())  ||
            warehouse.last_name.toLowerCase().includes(this.search.toLowerCase()) ||
            warehouse.emp_no.toLowerCase().includes(this.search.toLowerCase())
          );
        }
      
        getAll(indent_type:any)
        {
           this.apiService.get('materialtransferrequest')
                  .subscribe(
                      data => {
                        //  console.log(data.message);
                        this.locationList = data.data;
                         this.inputs = data.data;
                       //  this.inputs.push({ id: '', warehouse_name: '', warehouse_code:'' });
                       this.filteredWarehouses = this.inputs;
                         console.log('this.locationList:'+JSON.stringify(this.locationList));
                      });
        }
        
        // chooseWhse(model:any){
        //  // this.additemComponent.selectedWarehouse(model);
        //  this.selectedWarehouse.emit(model);
        //   console.log("model",model);
        //   this.activeModal.close();
        // }
      
        chooseWhse(){
          console.log('selected_chk:',this.selectedItems);
          if(this.selectedItems.length == 0)
            {
              alert('Please select atleast one.');
              return;
            }
          this.selectedWarehouse.emit(this.selectedItems);
          this.activeModal.close();
      }
      
      onCheckboxChange(event: any, itemId: number): void {
        if (event.target.checked) {
          this.selectedItems.push(itemId);
        } else {
          const index = this.selectedItems.indexOf(itemId);
          if (index > -1) {
            this.selectedItems.splice(index, 1);
          }
        }
        console.log('Selected Items:', this.selectedItems);
      }
      
         
      
        openAddWhseModal(){
          const modalOptions: NgbModalOptions = {
            backdrop: 'static',
            keyboard: false,
            size:'lg'
          };
        
          const modalRef = this.modal.open(AddrequestComponent, modalOptions);
          modalRef.componentInstance.modalRef = modalRef;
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
      