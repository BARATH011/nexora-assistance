
// import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
// import { ActivatedRoute, Router } from '@angular/router';
// import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
// import { ApiService } from 'src/app/_services/api.service';
// import { ModalService } from 'src/app/_services/modal.service';
// import { SharedModule } from 'src/app/theme/shared/shared.module';
// import { TreeNode } from 'src/app/_interface/tree-node';
// import { ToastrService } from 'ngx-toastr';
// import { AddcaComponent } from './addca/addca.component';
// import { UserAccessService } from 'src/app/_services/user-access.service';
// import { IconButtonService } from 'src/app/_services/icon-button.service';
// @Component({
//   selector: 'app-accounts',
//   standalone: true,
//   imports: [SharedModule],
//   templateUrl: './accounts.component.html',
//   styleUrl: './accounts.component.scss'
// })
// export class AccountsComponent {

//   tableHeaders = [
//     // {key:'id', display:'#' },
//     { key: 'name', display: 'Account Name' },

//   ];

//   checkedValues = { value1: false, value2: false, value3: false };
//   selectall: any = false;
//   loading = false;
//   returnUrl: string | undefined;
//   dataList: any = [];
//   modalRef: any;
//   model: any = {};
//   //selectedItems: number[] = [];
//   selectedItems: Set<number> = new Set<number>();


//   public userPermissions: any = {};
//   public buttonConfig: any = {};
//   public rowBtnConfig: any = [];
//  @Input() state: any;
//   @Input('itemId') itemId!: number;
//   @Input('tabId') tabId!: number;
//   @Input('tabFlg') tabFlg!: number;
//   @Input('title') title!: string;
//   @Input('menuId') menuId!: number;

//   constructor(
//     private route: ActivatedRoute,
//     private router: Router,
//     private modal: NgbModal,
//     private modalService: ModalService,
//     private apiService: ApiService,
//      private iconButtonService: IconButtonService,
//     private cdr: ChangeDetectorRef,
//     private zone: NgZone,
//     private toastr: ToastrService,
//     private userAccessService: UserAccessService,
//   ) { }

//   ngOnInit() {
//     this.configureButtons()
//     this.getAll();

//   }

//   configureButtons() {
//     this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
//     console.log(this.userPermissions);
//     // Configure the Add New button
//     if (this.userPermissions?.is_addnew) {
//       this.buttonConfig = {
//         name: 'Add New',
//         onclickevent: () => this.addNew(),

//       };
//     }
//     // Configure row actions like Edit and Delete
//     if (this.userPermissions?.is_edit) {
//       this.rowBtnConfig = [
//         {
//           name: 'Edit',
//           class: 'btn-primary',
//           onclick: (item: any) => this.editItem(item),
//         },
//         // delete: {
//         //   name: 'Delete',
//         //   onclickevent: (row) => this.deleteRow(row),
//         //   visible: this.userPermissions?.canDelete || false
//         // }
//       ];
//     }
//   }

//   getAll() {
//     this.apiService.get('caccount/parentBylevel/1')
//       .subscribe(
//         data => {
//           //  console.log(data.message);
//           this.dataList = data.data;
//           // console.log('this.dataList:'+JSON.stringify(this.dataList));
//         });
//   }
//   addNew() {
//     this.modalRef = this.modalService.showStaticModal('lg', 'Add Item', AddcaComponent);
//   }
//   editItem(item: any) {
//     this.modalRef = this.modalService.showStaticModal('lg', 'Edit Item', AddcaComponent);
//     this.modalRef.componentInstance.itemId = item;
//   }
//   toggleselectAll(value: boolean) {
//     this.selectall = value;
//     console.log('Checked selectall:', this.selectall);
//     this.dataList.forEach(item => {
//       if (this.selectall) {
//         this.selectedItems.add(item.id);
//       }
//       else {
//         this.selectedItems.delete(item.id);
//       }
//       // this.selectedItems[item.id] = this.selectall;
//     });
//     console.log('Checked values:', this.selectedItems);
//   }
//   toggleLock(event: any, itemId: number): void {
//     if (event.target.checked) {
//       this.selectedItems.add(itemId); // Add item ID to selectedItems Set
//     } else {
//       this.selectedItems.delete(itemId); // Remove item ID from selectedItems Set
//     }
//     this.selectall = !this.selectall;
//     console.log('Checked values:', this.selectedItems);
//   }
//   isChecked(itemId: number): boolean {
//     return this.selectedItems.has(itemId);
//   }
//   getCheckedValues() {
//     // const checkedValues = this.checkedValues.filter(value => value); // Filter out unchecked values
//     console.log('Checked values:', this.selectedItems);
//   }
//   openCAModel() {
//     if (this.selectedItems?.size == 0) {
//       alert("Please select atleast on category");
//       return;
//     }
//     this.modalRef = this.modalService.showStaticModal('lg', 'Edit Chart of Accounts', AddcaComponent);
//     this.modalRef.componentInstance.selectedItems = this.selectedItems;
//   }

//   handleSelectedItems(selectedItems: any[]): void {
//     console.log('Selected Items in Parent Component:', selectedItems);
//     // Handle selected items as needed
//     selectedItems.map(item => {
//       this.selectedItems.add(item);
//     })


//   }
// }


import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { TreeNode } from 'src/app/_interface/tree-node';
import { ToastrService } from 'ngx-toastr';
import { AddcaComponent } from './addca/addca.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';

@Component({
  selector: 'app-accounts',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './accounts.component.html',
  styleUrl: './accounts.component.scss'
})
export class AccountsComponent {

  tableHeaders = [
    { key: 'name', display: 'Account Name' },
  ];

  checkedValues = { value1: false, value2: false, value3: false };
  selectall: any = false;
  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;
  model: any = {};
  selectedItems: Set<number> = new Set<number>();
  accountsTree: any[] = []; 
  expandedItems: Set<number> = new Set<number>(); 

  public userPermissions: any = {};
  public buttonConfig: any = {};
  public rowBtnConfig: any = [];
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
    private modalService: ModalService,
    private apiService: ApiService,
    private iconButtonService: IconButtonService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private userAccessService: UserAccessService,
  ) { }

  ngOnInit() {
    this.configureButtons()
    this.getAll();
    this.getAllTreeLvl();
  }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    console.log(this.userPermissions);

    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew(),
      };
    }

    if (this.userPermissions?.is_edit) {
      this.rowBtnConfig = [
        {
          name: 'Edit',
          class: 'btn-primary',
          onclick: (item: any) => this.editItem(item),
        },
      ];
    }
  }

  getAllTreeLvl() {
    this.apiService.get('caccount/trees') 
      .subscribe(
        data => {
          this.accountsTree = data.data || data;
          // this.dataList = this.flattenTree(this.accountsTree); 
        });
  }

    getAll() {
    this.apiService.get('caccount/parentBylevel/1')
      .subscribe(
        data => {
          //  console.log(data.message);
          this.dataList = data.data;
          // console.log('this.dataList:'+JSON.stringify(this.dataList));
        });
  }


  flattenTree(tree: any[], level: number = 0, parentId: number = 0): any[] {
    let result: any[] = [];
    
    tree.forEach(node => {
    
      const flattenedNode = {
        ...node,
        level: level,
        parentId: parentId,
        hasChildren: node.children && node.children.length > 0,
        isExpanded: this.expandedItems.has(node.id)
      };
      result.push(flattenedNode);
      
  
      if (flattenedNode.isExpanded && node.children && node.children.length > 0) {
        result = result.concat(this.flattenTree(node.children, level + 1, node.id));
      }
    });
    
    return result;
  }


  toggleExpand(item: any): void {
    if (item.hasChildren) {
      if (this.expandedItems.has(item.id)) {
        this.expandedItems.delete(item.id);
      } else {
        this.expandedItems.add(item.id);
      }
   
      this.dataList = this.flattenTree(this.accountsTree);
    }
  }

  addNew() {
    this.modalRef = this.modalService.showStaticModal('lg', 'Add Item', AddcaComponent);
  }

  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('lg', 'Edit Item', AddcaComponent);
    this.modalRef.componentInstance.itemId = item;
  }

  toggleselectAll(value: boolean) {
    this.selectall = value;
      const selectAllRecursive = (nodes: any[]) => {
      nodes.forEach(node => {
        if (value) {
          this.selectedItems.add(node.id);
        } else {
          this.selectedItems.delete(node.id);
        }
        
    
        if (node.children && node.children.length > 0) {
          selectAllRecursive(node.children);
        }
      });
    };
  
    selectAllRecursive(this.dataList);
 
  }

  toggleLock(event: any, itemId: number): void {
    if (event.target.checked) {
      this.selectedItems.add(itemId);
      
  
      const selectChildrenRecursive = (nodes: any[]) => {
        nodes.forEach(node => {
          this.selectedItems.add(node.id);
          if (node.children && node.children.length > 0) {
            selectChildrenRecursive(node.children);
          }
        });
      };
      
 
      const findAndSelectChildren = (nodes: any[], targetId: number) => {
        for (const node of nodes) {
          if (node.id === targetId) {
            if (node.children && node.children.length > 0) {
              selectChildrenRecursive(node.children);
            }
            break;
          }
          if (node.children && node.children.length > 0) {
            findAndSelectChildren(node.children, targetId);
          }
        }
      };
      
      findAndSelectChildren(this.accountsTree, itemId);
    } else {
      this.selectedItems.delete(itemId);
   
      const deselectChildrenRecursive = (nodes: any[]) => {
        nodes.forEach(node => {
          this.selectedItems.delete(node.id);
          if (node.children && node.children.length > 0) {
            deselectChildrenRecursive(node.children);
          }
        });
      };
      
   
      const findAndDeselectChildren = (nodes: any[], targetId: number) => {
        for (const node of nodes) {
          if (node.id === targetId) {
            if (node.children && node.children.length > 0) {
              deselectChildrenRecursive(node.children);
            }
            break;
          }
          if (node.children && node.children.length > 0) {
            findAndDeselectChildren(node.children, targetId);
          }
        }
      };
      
      findAndDeselectChildren(this.accountsTree, itemId);
    }
    
    console.log('Checked values:', this.selectedItems);
  }

  isChecked(itemId: number): boolean {
    return this.selectedItems.has(itemId);
  }

  getCheckedValues() {
    console.log('Checked values:', this.selectedItems);
  }

  openCAModel() {
    if (this.selectedItems?.size == 0) {
      alert("Please select at least one category");
      return;
    }
    this.modalRef = this.modalService.showStaticModal('lg', 'Edit Chart of Accounts', AddcaComponent);
    this.modalRef.componentInstance.selectedItems = this.selectedItems;
  }

  handleSelectedItems(selectedItems: any[]): void {
    console.log('Selected Items in Parent Component:', selectedItems);
    selectedItems.map(item => {
      this.selectedItems.add(item);
    })
  }


  async exportToExcel() {
    try {
  
      
      let selectedItems  = new Set<number>();
       const selectAllRecursive = (nodes: any[]) => {
      nodes.forEach(node => {
        
          selectedItems.add(node.id);
         
        
    
        if (node.children && node.children.length > 0) {
          selectAllRecursive(node.children);
        }
      });
    };
  
    selectAllRecursive(this.accountsTree);

    if (selectedItems.size === 0) {
        this.toastr.warning('Please select at least one account to export');
        return;
      }
    
      const selectedAccountsTree = this.getSelectedAccountsTree(this.accountsTree, Array.from(selectedItems));
      
     
      await this.iconButtonService.exportAccountsToExcel(selectedAccountsTree, 'chart_of_accounts');
      
      this.toastr.success('Accounts exported to Excel successfully');
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      this.toastr.error('Failed to export accounts to Excel');
    }
  }


  getSelectedAccountsTree(accounts: any[], selectedIds: number[]): any[] {
    return accounts
      .filter(account => {
     
        return selectedIds.includes(account.id) || 
               this.hasSelectedDescendants(account, selectedIds);
      })
      .map(account => {
        const clonedAccount = {...account};
        

        if (clonedAccount.children && clonedAccount.children.length > 0) {
          clonedAccount.children = this.getSelectedAccountsTree(clonedAccount.children, selectedIds);
        }
        
        return clonedAccount;
      });
  }

 
  hasSelectedDescendants(account: any, selectedIds: number[]): boolean {
    if (selectedIds.includes(account.id)) {
      return true;
    }
    
    if (account.children && account.children.length > 0) {
      return account.children.some((child: any) => 
        this.hasSelectedDescendants(child, selectedIds)
      );
    }
    
    return false;
  }
}