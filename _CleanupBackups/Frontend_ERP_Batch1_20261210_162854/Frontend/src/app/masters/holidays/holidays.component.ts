import { ChangeDetectorRef, Component, Input, NgZone, OnDestroy, OnInit, ViewChild } from '@angular/core';
  import { ActivatedRoute, Router } from '@angular/router';
  import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
  import { ApiService } from 'src/app/_services/api.service';
  import { ModalService } from 'src/app/_services/modal.service';
  import { SharedModule } from 'src/app/theme/shared/shared.module';
  
  import { ToastrService } from 'ngx-toastr'; 
  
  import { Subject } from 'rxjs';
  import { MasterdataService } from 'src/app/_services/masterdata.service';
  import { UserAccessService } from 'src/app/_services/user-access.service';
import { AddHolidayComponent } from './add-holiday/add-holiday.component';

@Component({
  selector: 'app-holidays',
  // standalone: true,
  // imports: [],
  templateUrl: './holidays.component.html',
  styleUrl: './holidays.component.scss'
})
export class HolidaysComponent {
  
    rowBtnConfig = [
     
    ];
     
    tableHeaders = [ 
      // {key:'id', display:'#'},
    
      {key:'name', display:'Name'},
      
     // {key:'is_active', display:'Status', condition: (item) => item.is_active == 1 ? 'Active' : 'Inactive'},
    ];
  
    loading = false;
    returnUrl: string | undefined;
    dataList: any = [];
    modalRef : any;
     
    // private menuId = 117; // The ID for this menu
    public userPermissions: any = {};
    public buttonConfig:any = {};
  // title: any;
    @Input() state: any;
    @Input('itemId') itemId!: number;
    @Input('tabId') tabId!: number;
    @Input('tabFlg') tabFlg!: number;
    @Input('title') title!: string;
    @Input('menuId') menuId!: number;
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
      private userAccessService: UserAccessService
    ) { }
   
  ngOnInit() {
  
   // Configure button visibility based on user permissions
   this.configureButtons();
    
      this.getAll();
     
      this.masterService.getDataList().subscribe(dataList => {
        this.dataList = dataList;
      });
    }
  
    
  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    // this.title = this.userPermissions.title;
    // Configure the Add New button
    if(this.userPermissions?.is_addnew)
    {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew(),
        
      };
    }
   
   
   // Configure row actions like Edit and Delete
   if(this.userPermissions?.is_edit)
    {
      this.rowBtnConfig = [
        {
          name: 'Edit',
          class: 'btn-primary',
          onclick: (item: any) => this.editItem(item),
        },
        // delete: {
        //   name: 'Delete',
        //   onclickevent: (row) => this.deleteRow(row),
        //   visible: this.userPermissions?.canDelete || false
        // }
      ];
    }
    
   }
    getAll()
    {
       this.apiService.get('holidays')
              .subscribe(
                  data => {
                    //  console.log(data.message);
                     this.dataList = data.data;
                     
                  });
    }
    addNew(){

      this.modalRef =  this.modalService.showStaticModal('lg','Add '+this.title, AddHolidayComponent);
    }
    editItem(item: any){

      this.modalRef =  this.modalService.showStaticModal('lg','Edit '+this.title, AddHolidayComponent);
      this.modalRef.componentInstance.itemId = item; 
    }
   
     ngOnDestroy(): void {
      
    }
  
  }
  