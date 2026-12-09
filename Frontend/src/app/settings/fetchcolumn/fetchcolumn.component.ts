import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { SharedService } from 'src/app/shared/shared.service';


@Component({
  selector: 'app-fetchcolumn',
  //standalone: true,
  //imports: [],
  templateUrl: './fetchcolumn.component.html',
  styleUrl: './fetchcolumn.component.scss'
})
export class FetchcolumnComponent {
  loading = false;
  title: any = "Select Columns";
  returnUrl: string | undefined;
  btnName = "choose";

  @Input() tableName: any;
  inputs: {  tableName: string }[] = [];
  settingsData: any = { TableName: '', Query: '', column_name:  []};
  selectedItems: string[] = [];
  locationList: any = [];
  modalRef: any;
  search: any;
  filteredWarehouses: any[] = [];
  @Input() method: any = "Single";
  @Output() Selectedquery: EventEmitter<any> = new EventEmitter<any>();
  @Output() selectedcolumns: EventEmitter<any> = new EventEmitter<any>();

  tableHeaders = [

    { key: 'COLUMN_NAME', display: 'Column Name' },

  ];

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
    private sharedService: SharedService,  // Inject the shared service
    public activeModal: NgbActiveModal
  ){
    // this.filteredWarehouses = this.inputs;
  }




  ngOnInit() {

    this.getAll(this.tableName);

  }

  getAll(tableName: any) {
    if(tableName){

      this.settingsData.tableName=tableName;
      this.settingsData.Query=`select * from ${tableName}`;


      const query = this.settingsData.Query;
      //const TableName = this.settingsData.TableName;
      console.log('Submitting query:', query);
      this.apiService.post('settings/getTableData', { tableName })
        .subscribe(
          data => {
           // Extract column names from the fetched data
           //console.log('API Response:', data);
           //alert(data);
           this.inputs = data.data;
           this.filteredWarehouses = this.inputs.map((col: any) => ({ COLUMN_NAME: col }));  // Adjust mapping if necessary
           console.log('Mapped Column names:', this.filteredWarehouses);
          },
          error => {
            console.error('Error fetching data:', error);
            this.toastr.error('Failed to fetch data' ); // Display error message

          }
        );

 }

  }

handleSelectedItems(selectedItems: any[]): void {

    // Handle selected items as needed
    this.selectedItems = selectedItems;
 }


  GenerateQuery() {
   // alert(this.selectedItems.length);

    if(this.selectedItems.length == 0){
      alert('Please select atleast one.');
      return;
    }
   // alert(this.selectedItems);

   const tableName = this.settingsData.tableName;


   const columnNames = this.selectedItems.map((item: any) => item.COLUMN_NAME || item);  // Adjust based on the structure of selectedItems

  this.settingsData.Query = `SELECT ${columnNames.join(', ')} FROM ${tableName}`
   //alert(this.settingsData.Query);


   this.sharedService.updateQuery(this.settingsData.Query);
   this.activeModal.close();


  }



  closeModal() {
    this.activeModal.close();
    // Remove objects with empty id and name properties
    //this.locationList = this.locationList.filter((location: { id: any; name: string; }) => location.id !== "" && location.name !== "");

    //console.log(' this.locationLit----:',  this.locationList)
    // this.warehouseService.setStateList(this.locationList);
  }



}
