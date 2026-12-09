import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
  import { ActivatedRoute, Router } from '@angular/router';
  import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
  import { ApiService } from 'src/app/_services/api.service';
  import { ModalService } from 'src/app/_services/modal.service';
  import { SharedModule } from 'src/app/theme/shared/shared.module';
  
  import { ToastrService } from 'ngx-toastr';
  
  import { MasterdataService } from 'src/app/_services/masterdata.service';
  import { WarehouseService } from 'src/app/_services/warehouse.service';
import { AddLeaveAppComponent } from '../add-leave-app/add-leave-app.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
  
@Component({
  selector: 'app-find-leave-app',
  // standalone: true,
  // imports: [],
  templateUrl: './find-leave-app.component.html',
  styleUrl: './find-leave-app.component.scss'
})
export class FindLeaveAppComponent {
  
    
      tableHeaders = [
        { key: 'application_no', display: 'App No' },
        { key: 'employee.name', display: 'Emp Name' },
        { key: 'leave.code', display: 'Leave Code' },
        { key: 'document_date', display: 'Doc Date', format: 'dateFormat' },
        { key: 'preparedBy.name', display: 'Prepared By' },
         
      ];
    
      buttonConfig = [
        {
          name: 'Choose',
          class: 'btn-primary',
          onclick: (item: any) => this.chooseWhse(item)
        }
      ];
    
      @Input() employee_id: any;
      @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
      inputs: { id: any, first_name: string, last_name: string, emp_no: string }[] = [];
      @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
      @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;
      loading = false;
      title: any = "Find ";
      returnUrl: string | undefined;
      btnName = "Choose";
      locationList: any = [];
      modalRef: any;
      search: any;
      filteredWarehouses: any[];
      selectedItems: number[] = [];
      private menuId = 119; // The ID for this menu
      public userPermissions: any = {};
      constructor(
        private route: ActivatedRoute,
        private router: Router,
        private modal: NgbModal,
        private modalService: ModalService,
        private apiService: ApiService,
        private cdr: ChangeDetectorRef,
        private zone: NgZone,
        private toastr: ToastrService,
        private masterService: MasterdataService,
        public activeModal: NgbActiveModal,
        private warehouseService: WarehouseService,
        private userAccessService: UserAccessService,
    
      ) {
        this.filteredWarehouses = this.inputs;
      }
    
      ngOnInit() {
        this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);

        this.title = this.title + this.userPermissions.title;
        console.log('employee_id:', this.employee_id);
        this.getAll(this.employee_id);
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
          warehouse.first_name.toLowerCase().includes(this.search.toLowerCase()) ||
          warehouse.last_name.toLowerCase().includes(this.search.toLowerCase()) ||
          warehouse.emp_no.toLowerCase().includes(this.search.toLowerCase())
        );
      }
    
      getAll(employee_id:any) {
        this.apiService.get('leaveapplications/getByEmpid/'+employee_id)
          .subscribe(
            data => {
              //  console.log(data.message);
              this.locationList = data.data;
              this.inputs = data.data;
              this.filteredWarehouses = this.inputs;
            });
      }
    
      chooseWhse(model: any) {
        this.selectedWarehouse.emit(model);
        console.log("model", model);
        this.activeModal.close();
      }
    
      // chooseWhse() {
      //   console.log('selected_chk:', this.selectedItems);
      //   if (this.selectedItems.length == 0) {
      //     alert('Please select atleast one.');
      //     return;
      //   }
      //   this.selectedWarehouse.emit(this.selectedItems);
      //   this.activeModal.close();
      // }
    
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
    
      openAddWhseModal() {
        const modalOptions: NgbModalOptions = {
          backdrop: 'static',
          keyboard: false,
          size: 'xl'
        };
    
        const modalRef = this.modal.open(AddLeaveAppComponent, modalOptions);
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
    
    