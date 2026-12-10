import { ChangeDetectorRef, Component, EventEmitter, Input, NgZone, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { FindcaComponent } from '../../accounts/findca/findca.component';

@Component({
  selector: 'app-add-bp-group',
  templateUrl: './add-bp-group.component.html',
  styleUrl: './add-bp-group.component.scss'
})
export class AddBpGroupComponent {
  levelOptions = [
  { value: 1, label: 'Level 1' },
  { value: 2, label: 'Level 2' },
  { value: 3, label: 'Level 3' },
  { value: 4, label: 'Level 4' },
  { value: 5, label: 'Level 5' }
];

  model: any = {
    id: '',
    group_name: "",
    description: "",
    accounts_receivable_id: '',
    down_payment_clearing_account_id: '',
     level: 1, 
  parent_id: 0,
    is_active: 1,
    accounts_receivable: null,
    down_payment_clearing_account: null
  };
  
  loading = false;
  @Input() openWin: string;
  @Input() bpGroupList: any[];
  @Input() itemId: any = { 
    id: "", 
    group_name: "", 
    description: "", 
    accounts_receivable_id: '', 
    down_payment_clearing_account_id: '',
    level: 1, 
    parent_id: 0,
    is_active: 1,
    accounts_receivable: null,
    down_payment_clearing_account: null
  };
  
  @Input('title') title!: string;
  btnName = "Save";
  @ViewChild('f') ngForm: NgForm;
  parentGroupList: any[] = [];
  searchIconActive = false;
  activeSearchType = '';

  dropdownData: any = {}; 
  
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    public activeModal: NgbActiveModal,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
     private mService: NgbModal,
  ) { }

  // ngOnInit() {
  //     if (this.model && this.model.id === '' && this.model.level) {

  //   this.btnName = "Save";
  //   console.log('Using model with level:', this.model.level);
  // } 
  //   if (this.itemId?.id == "") {
  //     this.btnName = "Save";
  //   } else {
  //     this.btnName = "Update";
  //   }
  //   this.model = { ...this.itemId };
  //   if (this.model.level) {
  //     console.log("this",this.model.level);
      
  //     this.model.level = Number(this.model.level);
  //   }
  //     this.getDropdownData();
  // }

  ngOnInit() {

  const isAddMode = this.itemId?.id == "";
  
  if (isAddMode) {
    this.btnName = "Save";
    
    if (this.model && this.model.id === '' && this.model.level) {

      console.log('Using passed model with level:', this.model.level);
    } else {
     
      this.model = { ...this.itemId };
    }
  } else {
    this.btnName = "Update";
    this.model = { ...this.itemId };
  }
  
 
  if (this.model.level) {
    console.log("Setting level to number:", this.model.level);
    this.model.level = Number(this.model.level);
  }
  
  this.getDropdownData();
}

  send() { this.ngForm.onSubmit(undefined); }

  saveBpGroupFormSubmit(f: NgForm) {
    // let dataModel = this.model;
     let dataModel = {
      ...this.model,
      level: this.model.level ? Number(this.model.level) : 1,
      parent_id: this.model.parent_id || null 
    };
    console.log("dataModel:", dataModel);
    
    if (f.invalid) {
      this.toastr.error('Please fill all required fields', 'Error');
      return;
    }
    
    let itemId = this.model.id;
    if (itemId == "") {
      this.saveBpGroup(dataModel);
    } else {
      this.updateBpGroup(dataModel);
    }
  }

    getDropdownData() {
    this.apiService.get('businesspartner/getDropdownData') 
      .subscribe(
        data => {
          if (data.status === 'success') {
            var dataList = data.data;
            this.parentGroupList = dataList?.bp_group_list || [];
          }
        },
        error => {
          console.error('Error loading dropdown data:', error);
        }
      );
  }

  // saveBpGroup(model: any) {
  //   this.loading = true;
  //   this.apiService.post('bp-group/add', model)
  //     .subscribe(
  //       data => {
  //         this.loading = false;
  //         if (data.status == "success") {
  //           this.toastr.success(data.message, 'Success');
  //           this.masterService.setBpGroupDataList(data.data);
  //           if (this.openWin == "businesspartner") {
  //             this.model.close();
  //           } else {
  //             this.modalService.close();
  //           }
  //         } else {
  //           this.toastr.error(data.message, 'Error');
  //         }
  //       },
  //       error => {
  //         this.loading = false;
  //         this.toastr.error('An error occurred while saving', 'Error');
  //       }
  //     );
  // }

  // updateBpGroup(model: any) {
  //   this.loading = true;
  //   let itemId = model.id;
  //   this.apiService.post('bp-group/update/' + itemId, model)
  //     .subscribe(
  //       data => {
  //         this.loading = false;
  //         if (data.status == "success") {
  //           this.toastr.success(data.message, 'Success');
  //           this.masterService.setBpGroupDataList(data.data);
  //           this.modalService.close();
  //         } else {
  //           this.toastr.error(data.message, 'Error');
  //         }
  //       },
  //       error => {
  //         this.loading = false;
  //         this.toastr.error('An error occurred while updating', 'Error');
  //       }
  //     );
  // }

  saveBpGroup(model: any) {
  this.loading = true;
  this.apiService.post('bp-group/add', model)
    .subscribe(
      data => {
        this.loading = false;
        if (data.status == "success") {
          this.toastr.success(data.message, 'Success');
          this.masterService.setBpGroupDataList(data.data);
          
         console.log("this.openWin", this.openWin)
          if (this.openWin == "businesspartner") {
            
            this.activeModal.close(data.data);
          } else {
            this.activeModal.close(data.data);
          }
        } else {
          this.toastr.error(data.message, 'Error');
        }
      },
      error => {
        this.loading = false;
        this.toastr.error('An error occurred while saving', 'Error');
      }
    );
}

updateBpGroup(model: any) {
  this.loading = true;
  let itemId = model.id;
  this.apiService.post('bp-group/update/' + itemId, model)
    .subscribe(
      data => {
        this.loading = false;
        if (data.status == "success") {
          this.toastr.success(data.message, 'Success');
          this.masterService.setBpGroupDataList(data.data);
       
          this.activeModal.close(data.data);
        } else {
          this.toastr.error(data.message, 'Error');
        }
      },
      error => {
        this.loading = false;
        this.toastr.error('An error occurred while updating', 'Error');
      }
    );
}

  openAccountModal(type: string) {
  const modalOptions = {
    keyboard: false,
    size: 'lg'
  };
  
  // Assuming you have an AccountSearchComponent for searching accounts
  // You might need to import and use your specific account search component
  const modalRef = this.mService.open(FindcaComponent, modalOptions);
    
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      console.log('Selected Account:', item);
      
      if (type === 'receivable') {
        this.model.accounts_receivable_id = item.id;
        this.model.accounts_receivable = {
          id: item.id,
          account_no: item.account_no,
          account_name: item.account_name,
          account_type: item.account_type,
          ...item
        };
      } else if (type === 'downpayment') {
        this.model.down_payment_clearing_account_id = item.id;
        this.model.down_payment_clearing_account = {
          id: item.id,
          account_no: item.account_no,
          account_name: item.account_name,
          account_type: item.account_type,
          ...item
        };
      }
      
      this.cdr.detectChanges();
    });
  }

  toggleSearchIcon(isActive: boolean, type: string = '') {
    setTimeout(() => {
      this.searchIconActive = isActive;
      if (type) {
        this.activeSearchType = type;
      }
    }, 200);
  }

  getAccountDisplayName(type: string): string {
    if (type === 'receivable') {
      return this.model.accounts_receivable?.account_name || '';
    } else if (type === 'downpayment') {
      return this.model.down_payment_clearing_account?.account_name || '';
    }
    return '';
  }

//   get filteredParentGroups() {
   
//     return this.parentGroupList
  
// }

  // get filteredParentGroups() {
  //   if (!this.model.level) return [];
    
  //   const currentLevel = Number(this.model.level);
    
  //   return this.parentGroupList?.filter(group => {
  //     const groupLevel = Number(group.level);
  //     return groupLevel < currentLevel && group.id !== this.model.id;
  //   }) || [];
  // }

  // onLevelChange() {
  //   this.model.parent_id = ''; 
  //   this.model.level = this.model.level ? Number(this.model.level) : 1;

  //   if (this.model.level === 1) {
  //     this.model.parent_id = null;
  //   }
    get filteredParentGroups() {
    if (!this.model.level || this.model.level <= 1) return [];
    
    const currentLevel = Number(this.model.level);
    const parentLevel = currentLevel - 1; // Immediate parent level
    
    console.log('Current Level:', currentLevel);
    console.log('Looking for parent level:', parentLevel);
    
    return this.parentGroupList?.filter(group => {
      const groupLevel = Number(group.level);
      // Show only groups from the immediate parent level
      // and exclude the current group if editing
      return groupLevel === parentLevel && group.id !== this.model.id;
    }) || [];
  }

  onLevelChange() {
    this.model.parent_id = ''; 
    this.model.level = this.model.level ? Number(this.model.level) : 1;

    if (this.model.level === 1) {
      this.model.parent_id = null;
    }
    
    console.log('Level changed to:', this.model.level);
    console.log('Available parent groups:', this.filteredParentGroups);
  }
}