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
  selector: 'app-fetchquery',
  //standalone: true,
  //imports: [],
  templateUrl: './fetchquery.component.html',
  styleUrl: './fetchquery.component.scss'
})
export class FetchqueryComponent {
  loading = false;
  title: any = "Select Query List";
  returnUrl: string | undefined;
  btnName = "choose";

  @Input() tableName: any;
  inputs: {  tableName: string }[] = [];
  settingsData: any = { Query: ''};
  selectedItems: string[] = [];
  locationList: any = [];
  modalRef: any;
  search: any;
  filteredWarehouses: any[] = [];
  @Input() method: any = "Single";
  @Output() Selectedquery: EventEmitter<any> = new EventEmitter<any>();
  @Output() selectedcolumns: EventEmitter<any> = new EventEmitter<any>();

  tableHeaders = [

    { key: 'saved_query', display: 'Query List' },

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

    this.getquerylist();

  }

  getquerylist() {

     this.apiService.get('settings/getquerylist')
        .subscribe(
          data => {
           // Extract column names from the fetched data
           //console.log('API Response:', data);
           //alert(data);
           this.inputs = data.data;
           this.filteredWarehouses = this.inputs.map((que: any) => ({ saved_query: que }));  // Adjust mapping if necessary
          // console.log('Mapped Query List:', this.filteredWarehouses);
          },
          error => {
           // console.error('Error fetching data:', error);
            this.toastr.error('Failed to fetch data' ); // Display error message

          }
        );



  }
  handleSelectedItems(selectedItems: any[]): void {
    // Ensure that only one item is selected at a time
    this.selectedItems = [selectedItems[0]]; // Keep only the first selected item

    const selectedItem: any = this.selectedItems[0];
    if (selectedItem && typeof selectedItem === 'object' && 'saved_query' in selectedItem) {
      this.settingsData.Query = (selectedItem as { saved_query: string }).saved_query;
    } else {
      this.settingsData.Query = ''; // Clear the query if no item or invalid item is selected
    }

    // Unselect any other items in the list
    this.filteredWarehouses.forEach((item: any) => {
      item.selected = item === selectedItem;
    });
  }




 SavedQuery() {
  
  if (!Array.isArray(this.selectedItems) || this.selectedItems.length === 0) {
    alert('Please select at least one.');
    return;
  }

  const selectedItem: any = this.selectedItems[0];

  if (selectedItem && typeof selectedItem === 'object' && 'saved_query' in selectedItem) {
    this.settingsData.Query = (selectedItem as { saved_query: string }).saved_query;
  } else {
    console.error('The selected item does not have the expected structure or is null.');
    alert('Invalid selected item format.');
    return;
  }


  // Optionally, log the converted data to see if it looks as expected
  //console.log('Converted Query:', this.settingsData.Query);

  // Update the query using your shared service, if needed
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
