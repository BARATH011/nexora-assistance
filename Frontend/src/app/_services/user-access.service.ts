import { Injectable } from '@angular/core';
import { UserAccess } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class UserAccessService {
  private userPermissions: UserAccess[] = [];
  

  constructor() {
    // On initialization, check if permissions are already stored in local storage
    const savedPermissions = localStorage.getItem('userPermissions');
    if (savedPermissions) {
      this.userPermissions = JSON.parse(savedPermissions);
    }
  }

  // Set user permissions
  setUserPermissions(permissions: UserAccess[]) {
    this.userPermissions = permissions;
    localStorage.setItem('userPermissions', JSON.stringify(permissions));
  }

  getUserPermissions() {
    const permissions:UserAccess[] = JSON.parse(localStorage.getItem('userPermissions'));
     this.userPermissions = permissions;
     return  this.userPermissions;
  }

  // Get permissions for a specific menu
  getPermissionForMenu(menu_id: any) {
   // console.log('this.menu_id:',menu_id)
    // const permissions:UserAccess[] = JSON.parse(localStorage.getItem('userPermissions'));
    // this.userPermissions = permissions;
   // console.log("this.userPermissions111111:",this.userPermissions)
    this.userPermissions = this.flattenMenu(this.userPermissions);
    // console.log("this.userPermissions:",this.userPermissions)
    const menu = this.userPermissions.find(p => p.menu_id === menu_id);
   // console.log("menu:", menu)
    
    return menu;
  }

  // Copy To navigation needs the target module's menu_id to open its tab with the
  // right permissions/approval context, but that id is environment-specific (set up
  // per deployment in Settings > Menu). Resolve it by title from the already-loaded
  // menu tree instead of hardcoding a guess.
  getMenuIdByTitle(title: string): number | undefined {
    const flat = this.flattenMenu(this.getUserPermissions() || []);
    const match = flat.find(m => (m.title || '').trim().toLowerCase() === title.trim().toLowerCase());
    return match?.menu_id;
  }

  // Copy To options are per-target-module: only offer "Copy To X" when the
  // user actually has Add New access on X's own screen.
  canAddTo(title: string): boolean {
    const menuId = this.getMenuIdByTitle(title);
    if (menuId === undefined) return false;
    const permissions: any = this.getPermissionForMenu(menuId);
    return !!(permissions?.is_addnew || permissions?.is_fullaccess);
  }

  // Clear permissions on logout
  clearUserPermissions() {
    this.userPermissions = [];
    localStorage.removeItem('userPermissions');
  }

  flattenMenu(menus: any[]) {
    let flatArray = [];

    menus.forEach(menu => {
        // Push the main menu item
        flatArray.push({
            menu_id: menu.menu_id,
            title: menu.title,
            id: menu.id,
            user_id: menu.user_id,
            is_list: menu.is_list,
            is_addnew: menu.is_addnew,
            is_edit: menu.is_edit,
            is_view: menu.is_view,
            is_fullaccess: menu.is_fullaccess,
            parent_id: menu.parent_id,
            menu_type: menu.menu_type
        });

        // Push submenu items if they exist
        if (menu.children && menu.children.length > 0) {
            menu.children.forEach(sub => {
                flatArray.push({
                    menu_id: sub.menu_id,
                    title: sub.title,
                    id: sub.id,
                    user_id: sub.user_id,
                    is_list: sub.is_list,
                    is_addnew: sub.is_addnew,
                    is_edit: sub.is_edit,
                    is_view: sub.is_view,
                    is_fullaccess: sub.is_fullaccess,
                    parent_id: sub.parent_id,
                    menu_type: sub.menu_type
                });

                 // Push subsubmenu items if they exist
                  if (sub.children && sub.children.length > 0) {
                    sub.children.forEach(subsubmenu => {
                        flatArray.push({
                            menu_id: subsubmenu.menu_id,
                            title: subsubmenu.title,
                            id: subsubmenu.id,
                            user_id: subsubmenu.user_id,
                            is_list: subsubmenu.is_list,
                            is_addnew: subsubmenu.is_addnew,
                            is_edit: subsubmenu.is_edit,
                            is_view: subsubmenu.is_view,
                            is_fullaccess: subsubmenu.is_fullaccess,
                            parent_id: subsubmenu.parent_id,
                            menu_type: subsubmenu.menu_type
                        });
                    });
                }
            });
        }
    });

    return flatArray;
}
}
