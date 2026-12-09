import { Component, ElementRef, OnInit, ViewChild, AfterViewInit, Input } from '@angular/core';
import { FormBuilder, FormGroup, NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { DattaConfig } from 'src/app/app-config';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { FetchcolumnComponent } from 'src/app/settings/fetchcolumn/fetchcolumn.component';
import { FetchqueryComponent } from 'src/app/settings/fetchquery/fetchquery.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { SharedService } from 'src/app/shared/shared.service';

import 'datatables.net';
import 'datatables.net-dt';
import 'datatables.net-responsive';
import 'datatables.net-responsive-dt';
import * as $ from 'jquery';


@Component({
  selector: 'app-table-list',
  //standalone: true,
  //imports: [],
  templateUrl: './table-list.component.html',
  styleUrl: './table-list.component.scss'
})
export class TableListComponent implements OnInit, AfterViewInit {

  settingsData: any = { TableName: '', Query: '', column_name: [] };
  Table_list: any;
  loading = false;
  tableData: any[] = []; // Variable to store the fetched data
  columnNames: string[] = []; // Variable to store column names
  fetchedData: any[] = []; // Variable to store fetched data
  dataFetchError: boolean = false; // Flag to track data fetch errors


  constructedQuery: string = ''; // Variable to store the constructed SQL query
  @ViewChild('dataTable', { static: false }) table: ElementRef;
  dataTable: any;
  modalRef: any;
  public userPermissions: any = {};
  private menuId = 45; // The ID for this menu
  public buttonConfig: any = {};


  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;

  constructor(private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private mService: NgbModal,
    private toastr: ToastrService,
    private userAccessService: UserAccessService,
    private masterService: MasterdataService,
    private sharedService: SharedService  // Inject the shared service
  ) { }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    //console.log(this.userPermissions);

    this.getTableList();
    this.sharedService.currentQuery.subscribe(query => {
      this.settingsData.Query = query;
      //console.log('Received query:', this.settingsData.Query);
    });
    // this.configureButtons();

  }
  ngAfterViewInit(): void {
    this.initializeDataTable();
  }
  initializeDataTable() {
    if (this.table && this.table.nativeElement) {
      if (this.dataTable) {
        this.dataTable.destroy();
      }
      this.dataTable = $(this.table.nativeElement).DataTable({
        responsive: true,
        order: [] // Enable column sorting
      });
    }
  }
  getTableList() {
    this.apiService.get('settings/getlist')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.Table_list = dataList?.Table_list;
        });
  }

  configureButtons() {
    console.log(this.userPermissions);
    // Configure the Add New button

    this.buttonConfig = {
      name: 'Filter Column',
      class: 'btn-info',
      onclickevent: () => this.filterColumns(),

    };

  }

  filterColumns() {
    const modalRef = this.mService.open(FetchcolumnComponent, { size: 'md' });
    modalRef.componentInstance.tableName = this.settingsData.TableName;

  }
  showQueryList() {
    const modalRef = this.mService.open(FetchqueryComponent, { size: 'lg' });
    modalRef.componentInstance.query = this.settingsData.Query;

  }


  onOptionChange(TableName: string) {

    //alert(TableName);
    if (TableName) {
      this.settingsData.Query = `select * from ${TableName}`;


      const query = this.settingsData.Query;
      //const TableName = this.settingsData.TableName;
      console.log('Submitting query:', query);

    } else {
      this.settingsData.Query = '';
    }


  }
  /*
  
    updateConstructedQuery(){
  
      console.log('Selected columns:', this.settingsData.column_name);
  
        const selectedColumns = this.settingsData.column_name;
        const tableName = this.settingsData.TableName;
        // Construct the SQL query
        this.settingsData.Query = `SELECT ${selectedColumns.join(', ')} FROM ${tableName}`;
  
  
    }
  
  */


  validateQuery(query) {
    // Define the allowed query types with regex pattern
    const allowedPattern = /^(SELECT|DELETE|TRUNCATE)\s/i;

    // Test the input query against the pattern
    return allowedPattern.test(query);
  }



  gettablevalue() {
    const query = this.settingsData.Query;
    const TableName = this.settingsData.TableName;
    console.log('Submitting query:', query);

    // Validate the query before making the API request

    if (!this.validateQuery(query)) {
      console.error('Invalid query. Only SELECT, DELETE, and TRUNCATE queries are allowed.');
      this.toastr.error('Failed to fetch data: Only SELECT, DELETE, and TRUNCATE queries are allowed.');
      this.dataFetchError = true; // Set error flag on failure
      return; // Exit the function if the query is invalid
    }

    this.apiService.post('settings/getdatalist', { query })
      .subscribe(
        data => {
          // Extract column names from the fetched data
          console.log('Data fetched successfully:', data);

          this.tableData = data.data; // Store the fetched data
          this.dataFetchError = false; // Set error flag on failure
          //this.refreshDataTable();



        },
        error => {
          console.error('Error fetching data:', error);
          this.toastr.error('Failed to fetch data: Error in query'); // Display error message
          this.dataFetchError = true; // Set error flag on failure

        }
      );
  }


  saveQuery() {
    const query = this.settingsData.Query;
    console.log('Saving query:', query);
    // Implement your logic to save the query here
    // You can also use the shared service to pass the query to another component if needed

    if (!this.validateQuery(query)) {
      console.error('Invalid query. Only SELECT, DELETE, and TRUNCATE queries are allowed.');
      this.toastr.error('Failed to fetch data: Only SELECT, DELETE, and TRUNCATE queries are allowed.');
      this.dataFetchError = true; // Set error flag on failure
      return; // Exit the function if the query is invalid
    }
    this.apiService.post('settings/savequery', { query })
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            // setTimeout(() => {
            //   location.reload();
            // }, 2000)

          }
          else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }

  refreshDataTable() {
    if (this.dataTable) {
      this.dataTable.clear();
      this.dataTable.rows.add(this.tableData);
      this.dataTable.draw();
    } else {
      this.initializeDataTable(); // Initialize DataTable if it's not already initialized
    }
  }

}
