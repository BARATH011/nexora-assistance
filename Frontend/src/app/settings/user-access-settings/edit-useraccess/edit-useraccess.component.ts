import { Component, Input } from '@angular/core';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-edit-useraccess',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './edit-useraccess.component.html',
  styleUrl: './edit-useraccess.component.scss'
})
export class EditUseraccessComponent {
  title: any = "Edit User Menu Access"
  menuAccess: any = [{ menu_name: '', menu_type: '', submenu: [{ menu_name: '', menu_type: '', submenu: [{ menu_name: '', menu_type: '' }] }] }];
  btnName: any = "Update";
  loading: boolean = false;
  menuSortingOrderAccess: boolean = false;
  spareListPageAccess: boolean = false; 
  usersList: any;
  modalRef: any;
  @Input() itemId: any = '';
  user_name: any = '';
  user_id: any = '';
  // For 'Select All' checkboxes
  selectAllList = false;
  selectAllAddNew = false;
  selectAllEdit = false;
  selectAllView = false;

  constructor(
    private apiService: ApiService,
    private modalService: ModalService,
    private toastr: ToastrService,
    public activeModal: NgbActiveModal,
  ) {

  }

  ngOnInit() {

    this.user_id = this.itemId?.id;
    this.user_name = this.itemId?.name;
    this.title = "Edit User Menu Access - " + this.user_name;
    this.getMenuList(this.user_id);
    this.getMenuSortingAccess(this.user_id);
  }

  getMenuSortingAccess(user_id: any) {

    this.apiService
      .get('usersmenuaccess/menuSortingAccess/' + user_id)
      .subscribe(
        (data: any) => {

          this.menuSortingOrderAccess =
            data?.data?.menu_sorting_order === true ||
            data?.data?.menu_sorting_order === 1;
           this.spareListPageAccess =
            data?.data?.spare_list_access === true ||
            data?.data?.spare_list_access === 1;

        },
        (error) => {

          console.error(
            'Error fetching Menu Sorting Order access',
            error
          );

          this.menuSortingOrderAccess = false;
          this.spareListPageAccess = false;
        }
      );
  }  

  // getMenuList(user_id: any) {
  //   this.apiService.get('usersmenuaccess/' + user_id).subscribe(
  //     (data: any) => {
  //       this.menuAccess = data.data;
  //       this.normalizeAccess(this.menuAccess);
  //     },
  //     (error) => {
  //       console.error("Error fetching menu data", error);
  //     }
  //   );
  // }

  getMenuList(user_id: any) {
  this.apiService.get('usersmenuaccess/' + user_id).subscribe(
    (data: any) => {

      console.log('FULL API RESPONSE:', data);
      console.log('MENU DATA:', data.data);

      this.menuAccess = data.data;
    },
    (error) => {
      console.error("Error fetching menu data", error);
    }
  );
}

  toggleChild(node: any) {
    node.showChildren = !node.showChildren;
  }

  // Handle the access change event from the submenu access table
  onAccessChange(event: { submenu: any, accessType: string, value: boolean }): void {
    const { submenu, accessType, value } = event;
    submenu[accessType] = value;
    // Perform any additional logic here, e.g., updating the backend
    console.log('Access changed:', submenu, accessType, value);
  }

  savePermissions() {
    console.log(this.menuAccess);  // You can send this to your API for saving
  }

  setSubmenuAccess(menu: any): void {
    const fullAccess = menu.is_fullaccess; // Get the state of the main menu checkbox

    menu.submenu.forEach((submenu: any) => {
      // Set all submenu permissions based on the main menu checkbox
      submenu.is_list = fullAccess;
      submenu.is_addnew = fullAccess;
      submenu.is_edit = fullAccess;
      submenu.is_view = fullAccess;
      submenu.is_fullaccess = fullAccess;
      if (submenu?.submenu?.length > 0) {
        submenu?.submenu.forEach((subsubmenu: any) => {
          // Set all submenu permissions based on the main menu checkbox
          subsubmenu.is_list = fullAccess;
          subsubmenu.is_addnew = fullAccess;
          subsubmenu.is_edit = fullAccess;
          subsubmenu.is_view = fullAccess;
          subsubmenu.is_fullaccess = fullAccess;
        });
      }
    });
  }


  private openMenuId: number | null = null; // Track the currently open menu

  toggleAccordion(menuId: number) {
    this.openMenuId = this.openMenuId === menuId ? null : menuId; // Toggle the open menu
  }

  isOpen(menuId: number): boolean {
    return this.openMenuId === menuId; // Check if the menu is open
  }

  // updateCheckbox(menu: any, property: string, event: Event, ...ancestors: any[]) {
  // const target = event.target as HTMLInputElement;
  // menu[property] = target.checked;

  // menu.is_fullaccess = !!(
  //   menu.is_list ||
  //   menu.is_addnew ||
  //   menu.is_edit ||
  //   menu.is_view
  // );

  // // NEW: bubble up to every ancestor module — mark it accessible
  // // too (or turn it off only if nothing under it has access left),
  //   // WITHOUT cascading down to sibling screens.

  //   ancestors.forEach(ancestor => {
  //     ancestor.is_fullaccess = this.hasFullAccess(ancestor);
  //     ancestor.is_partial = !ancestor.is_fullaccess && this.hasAnyAccess(ancestor);
  //   });
    
  // // ancestors.forEach(ancestor => {
  // //   ancestor.is_fullaccess = target.checked ? true : this.hasAnyAccess(ancestor);
  // // });
  // }

updateCheckbox(menu: any, property: string, event: Event, ...ancestors: any[]) {
  const target = event.target as HTMLInputElement;

  // Update only the clicked permission
  menu[property] = target.checked;
}
// Single checkbox per screen — checking it grants full access (list/add/edit/view)
// to that screen in one click. Unchecking it revokes all four at once.
updateScreenAccess(node: any, event: Event, ...ancestors: any[]) {
  const target = event.target as HTMLInputElement;
  const checked = target.checked;

  // Full access for this screen only
  node.is_list = checked;
  node.is_addnew = checked;
  node.is_edit = checked;
  node.is_view = checked;
  node.is_fullaccess = checked;
}
// updateScreenAccess(node: any, event: Event, ...ancestors: any[]) {
//   const target = event.target as HTMLInputElement;
//   const checked = target.checked;

//   node.is_list = checked;
//   node.is_addnew = checked;
//   node.is_edit = checked;
//   node.is_view = checked;
//   node.is_fullaccess = checked;

//   ancestors.forEach(ancestor => {
//     ancestor.is_fullaccess = this.hasFullAccess(ancestor);
//     ancestor.is_partial = !ancestor.is_fullaccess && this.hasAnyAccess(ancestor);
//   });
// }
  

// Helper: does this node or any of its descendants have any access checked?
hasAnyAccess(node: any): boolean {
  if (node.is_list || node.is_addnew || node.is_edit || node.is_view) {
    return true;
  }
  if (node.submenu?.length > 0) {
    return node.submenu.some((child: any) => this.hasAnyAccess(child));
  }
  return false;
}
  
  // Does this node (and, if a group, ALL its descendants) have full access?
hasFullAccess(node: any): boolean {
  if (node.menu_type === 'item') {
    return !!(node.is_list && node.is_addnew && node.is_edit && node.is_view);
  }
  if (node.submenu?.length > 0) {
    return node.submenu.every((child: any) => this.hasFullAccess(child));
  }
  return false;
}

// Recompute is_fullaccess / is_partial bottom-up for the whole tree.
// Safe to run on load to self-heal any previously-saved bad flags.
normalizeAccess(nodes: any[]): void {
  nodes.forEach((node: any) => {
    if (node.submenu?.length > 0) {
      this.normalizeAccess(node.submenu);
      node.is_fullaccess = this.hasFullAccess(node);
      node.is_partial = !node.is_fullaccess && this.hasAnyAccess(node);
    }
  });
}
  onButtonClick(event: Event) {

    console.log('Button clicked');
  }
  stopPropagation(event: Event): void {

    event.stopPropagation(); // Prevents the event from bubbling up to the button

    console.log("Checkbox clicked, propagation stopped");
  }

  // send() {

  //   this.loading = true;  // Show loading indicator
  //   console.log("this.menuAccess:", this.menuAccess)
  //   // Call the backend to save the data
  //   this.apiService.post('usersmenuaccess/saveUserAccess/' + this.user_id, this.menuAccess)
  //     .subscribe(
  //       response => {
  //         if (response.status == "success") {
  //           this.toastr.success(response.message, 'Success');
  //           this.activeModal.close();
  //         }
  //         else {
  //           this.toastr.error(response.message, 'Error');
  //         }

  //         this.loading = false;
  //       },
  //       error => {
  //         console.error('Error saving user access', error);
  //         this.loading = false;
  //       }
  //     );
  // }

  send() {
    this.loading = true;
    console.log("this.menuAccess:", this.menuAccess);

    this.apiService.post(
      'usersmenuaccess/saveUserAccess/' + this.user_id,
      this.menuAccess
    ).subscribe(
      response => {
        if (response.status == "success") {
          this.toastr.success(response.message, 'Success');

          this.apiService.post(
            'usersmenuaccess/menuSortingAccess/' + this.user_id,
            {
              menu_sorting_order: this.menuSortingOrderAccess,
              spare_list_access: this.spareListPageAccess
            }
          ).subscribe(
            (sortingResponse: any) => {
              if (sortingResponse.status == "success") {
                this.activeModal.close();
              } else {
                this.toastr.error(sortingResponse.message, 'Error');
              }
            },
            error => {
              console.error('Error saving Menu Sorting Order access', error);
            }
          );
        } else {
          this.toastr.error(response.message, 'Error');
        }

        this.loading = false;
      },
      error => {
        console.error('Error saving user access', error);
        this.loading = false;
      }
    );
  }

  // Function to toggle all checkboxes for a particular column (e.g., list, addnew, etc.)
  toggleAll(column: string, value: boolean) {
    this.menuAccess.forEach(item => {
      item[column] = value;
    });
  }

  // Function to check if all checkboxes for a particular column are selected
  checkIfAllSelected(column: string) {
    const allSelected = this.menuAccess.every(item => item[column]);

    // Update the 'Select All' checkbox for that column
    if (column === 'list') {
      this.selectAllList = allSelected;
    } else if (column === 'addnew') {
      this.selectAllAddNew = allSelected;
    } else if (column === 'edit') {
      this.selectAllEdit = allSelected;
    } else if (column === 'view') {
      this.selectAllView = allSelected;
    }
  }

  expandAll() {
    this.menuAccess.forEach(item => {
      item.showChildren = true;
      if (item.submenu) {
        // item.showWchild = true;
        item.submenu.forEach(detail => detail.showChildren = true);
      }

    });
  }

  collapseAll() {
    this.menuAccess.forEach(item => {
      item.showChildren = false;
      if (item.submenu) {
        // item.showWchild = false;
        item.submenu.forEach(detail => detail.showChildren = false);
      }
      if (item.submenu?.submenu) {
        item.submenu?.submenu.forEach(detail => detail.showChildren = false);
      }
    });
  }

}
