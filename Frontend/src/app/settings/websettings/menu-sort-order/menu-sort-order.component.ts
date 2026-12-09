import { NgForm } from '@angular/forms';
import { ChangeDetectorRef, Component, Input, NgZone, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { CdkDrag, CdkDragDrop, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';

@Component({
  selector: 'app-menu-sort-order',
  standalone: true,
  imports: [SharedModule, CdkDropList, CdkDrag],
  templateUrl: './menu-sort-order.component.html',
  styleUrl: './menu-sort-order.component.scss'
})
export class MenuSortOrderComponent implements OnInit {

  @Input() selectedItems: any[] = [];
  @Input() userMode: boolean = false;
  @Input() userId: any = null;

  model: any = {
    id: '',
    current_name: '',
    type: '',
    url: '',
    is_approval: '0',
    is_serial_no: '0',
  };

  items = [
    { id: 1, name: 'Item 1' },
    { id: 2, name: 'Item 2' },
    { id: 3, name: 'Item 3' },
    { id: 4, name: 'Item 4' },
    { id: 5, name: 'Item 5' },
    { id: 6, name: 'Item 6' },
    { id: 7, name: 'Item 7' }
  ];

  loading: any = false;
  title: string = "Edit Menu Settings";
  @Input() itemId: any = '';
  @ViewChild('f') ngForm: NgForm;
  parent_list: any;
  btnName: any = "Update";
  disabled_flg: boolean = true;
  menu_parent_child_list: any = [];
  menu_child_list: any = [];
  userMenuAccess: any[] = [];

  // Optional fallback list used by fetchMenus() (from version 2)
  menus: any[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    private modalService: ModalService,
    private masterService: MasterdataService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    public activeModal: NgbActiveModal,
  ) { }

  ngOnInit() {
    console.log("node_id", this.itemId);

    if (this.userMode && this.userId) {
      this.getUserMenuAccess();
    } else {
      this.getDropdownData();
    }

    if (this.itemId != '') {
      this.disabled_flg = true;
      this.getById(this.itemId.id);
    } else {
      this.disabled_flg = false;
      this.title = "Menu Sorting Order";
    }
  }

  /**
   * Optional fallback fetch (from version 2). Not called from ngOnInit
   * since the sort-order flow uses getDropdownData / getUserMenuAccess.
   * Keep it if you want to render a simple read-only list in `menus`.
   */
  fetchMenus(): void {
    if (!this.userId) return;
    this.loading = true;
    this.apiService.get(`usersmenuaccess/userMenus/${this.userId}`).subscribe({
      next: (res: any) => {
        this.loading = false;
        if (res?.data) {
          this.menus = res.data;
        }
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  getUserMenuAccess() {
    this.apiService.get('usersmenuaccess/' + this.userId).subscribe((response: any) => {
      if (response.status !== 'success') return;
      this.userMenuAccess = response.data || [];

      this.apiService.get('settings/getDropdownData').subscribe((menuResponse: any) => {
        const allMenus = menuResponse.data?.menu_parent_child_list || [];

        const accessibleIds = new Set<number>();

        // const hasAccess = (menu: any): boolean => {
        //   return menu.is_list === true || menu.is_addnew === true ||
        //          menu.is_edit === true || menu.is_view === true || menu.is_fullaccess === true;
        // };

        const hasAccess = (menu: any): boolean => {
          return menu.is_list === true ||
                menu.is_list === 1 ||
                menu.is_list === '1';
        };

        // const collectAccessible = (menus: any[]): boolean => {
        //   let hasChildAccess = false;
        //   menus?.forEach((menu: any) => {
        //     const directAccess = hasAccess(menu);
        //     const childAccess = menu.submenu?.length ? collectAccessible(menu.submenu) : false;
        //     if (directAccess || childAccess) {
        //       accessibleIds.add(Number(menu.menu_id));
        //       hasChildAccess = true;
        //     }
        //   });
        //   return hasChildAccess;
        // };

        const collectAccessible = (menus: any[]): boolean => {
        let hasChildAccess = false;

        menus?.forEach((menu: any) => {

          const hasSubmenu = menu.submenu?.length > 0;
          const directAccess = !hasSubmenu && hasAccess(menu);
          const childAccess = hasSubmenu
            ? collectAccessible(menu.submenu)
            : false;

          if (directAccess || childAccess) {

            if (menu.menu_id) {
              accessibleIds.add(Number(menu.menu_id));
            }

            hasChildAccess = true;
          }
        });

        return hasChildAccess;
      };

        collectAccessible(this.userMenuAccess);

        this.menu_parent_child_list = allMenus.filter(
          (menu: any) => accessibleIds.has(Number(menu.id))
        );
      }, error => console.error('Error fetching menu list:', error));
    }, error => console.error('Error fetching user menu access:', error));
  }

  hasAnyAccess(menu: any, userMenuAccess: any[]): boolean {
    const hasDirectAccess =
      menu.is_list === true ||
      menu.is_addnew === true ||
      menu.is_edit === true ||
      menu.is_view === true ||
      menu.is_fullaccess === true;

    if (hasDirectAccess) {
      return true;
    }

    const access = userMenuAccess.find(
      (item: any) => Number(item.menu_id) === Number(menu.id)
    );

    if (access) {
      const hasAccess =
        access.is_list === true ||
        access.is_addnew === true ||
        access.is_edit === true ||
        access.is_view === true ||
        access.is_fullaccess === true;
      if (hasAccess) {
        return true;
      }
    }

    if (menu.submenu?.length) {
      return menu.submenu.some((child: any) => this.hasAnyAccess(child, userMenuAccess));
    }

    return false;
  }

  getUserMenuIds(menuList: any[]): number[] {
    const menuIds: number[] = [];

    const hasPermission = (value: any): boolean => {
      return value === true || value === 1 || value === '1';
    };

    const collectMenuIds = (menu: any): boolean => {
      const directAccess =
        hasPermission(menu.is_list) ||
        hasPermission(menu.is_addnew) ||
        hasPermission(menu.is_edit) ||
        hasPermission(menu.is_view) ||
        hasPermission(menu.is_fullaccess);

      let childAccess = false;

      if (menu.submenu?.length) {
        childAccess = menu.submenu.some((child: any) => collectMenuIds(child));
      }

      const hasAccess = directAccess || childAccess;

      if (hasAccess && menu.menu_id) {
        menuIds.push(Number(menu.menu_id));
      }

      return hasAccess;
    };

    menuList?.forEach((menu: any) => {
      collectMenuIds(menu);
    });

    return menuIds;
  }

  changeRadio(event: any) {
    let value = event.target.value;
    this.model.category_type = value;
  }

  getDropdownData() {
    this.apiService.get('settings/getDropdownData')
      .subscribe(data => {
        const dataList = data.data;
        this.menu_parent_child_list = dataList?.menu_parent_child_list || [];
      });
  }

  getById(node_id: any) {
    this.apiService.get('menusettings/' + node_id)
      .subscribe(
        data => {
          // console.log(data.message);
          this.model = data.data;
          console.log('this.model:' + JSON.stringify(this.model));
        });
  }

  changeLevel($event: any) {
    let level = $event.target.value;
    level = level - 1;
    this.model.parent_id = "";
    // this.getParentList(level);
  }

  send() { this.ngForm.onSubmit(undefined); }

  saveFormsubmit(f: NgForm) {
    let dataModel = this.model;
    console.log("dataModel:", dataModel);
    let itemId = dataModel.id;

    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    } else {
      this.updateItem(dataModel);
    }
  }

  saveItem(model: any) {
    this.apiService.post('menusettings/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
            this.modalService.close();
            this.activeModal.close();
          } else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }

  updateItem(model: any) {
    let itemId = model.id;
    this.apiService.post('menusettings/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
            this.modalService.close();
            this.activeModal.close();
          } else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }

  resetForm() {
    this.model = {};
    this.parent_list = [];
  }

  getChildMenu() {
    const parentId = Number(this.model.parent_id);
    this.menu_child_list = [];
    if (!parentId) return;

    this.apiService.get('menusettings/getByParentId/' + parentId).subscribe(
      (data: any) => {
        const allChildren = data.data || [];
        if (!this.userMode) {
          this.menu_child_list = allChildren;
          return;
        }

        const userAccess = this.userMenuAccess || [];

        const parentAccess = userAccess.some((menu: any) =>
          Number(menu.menu_id) === parentId &&
          (menu.is_list === true || menu.is_addnew === true ||
           menu.is_edit === true || menu.is_view === true ||
           menu.is_fullaccess === true)
        );

        // if (parentAccess) {
        //   this.menu_child_list = allChildren;
        // } else {
        //   const userMenuIds = new Set<number>();

        //   const collectIds = (menus: any[]) => {
        //     menus?.forEach((menu: any) => {
        //       if (menu.is_list === true || menu.is_addnew === true ||
        //           menu.is_edit === true || menu.is_view === true ||
        //           menu.is_fullaccess === true) {
        //         if (menu.menu_id) userMenuIds.add(Number(menu.menu_id));
        //       }
        //       if (menu.submenu?.length) collectIds(menu.submenu);
        //     });
        //   };

        //   collectIds(userAccess);

        //   this.menu_child_list = allChildren.filter(
        //     (menu: any) => userMenuIds.has(Number(menu.id))
        //   );
        // }

        const userMenuIds = new Set<number>();
        const collectIds = (menus: any[]): boolean => {
        let hasAnyAccess = false;
        menus?.forEach((menu: any) => {
          const hasOwnListAccess =
            menu.is_list === true ||
            menu.is_list === 1 ||
            menu.is_list === '1';
          const hasChildListAccess = menu.submenu?.length
            ? collectIds(menu.submenu)
            : false;
          if (hasOwnListAccess || hasChildListAccess) {
            if (menu.menu_id) {
              userMenuIds.add(Number(menu.menu_id));
            }
            hasAnyAccess = true;
          }
        });
        return hasAnyAccess;
      };

        collectIds(userAccess);

        this.menu_child_list = allChildren.filter(
          (menu: any) => userMenuIds.has(Number(menu.id))
        );

        this.apiService.get(
          'usersmenuaccess/userMenuSortOrder/' + this.userId + '/' + parentId
        ).subscribe(
          (sortResponse: any) => {
            const savedOrder = sortResponse.data || [];
            if (!savedOrder.length) return;

            const orderMap = new Map<number, number>();
            savedOrder.forEach((item: any) => {
              orderMap.set(Number(item.menu_id), Number(item.sort_order));
            });

            this.menu_child_list.sort((a: any, b: any) => {
              const orderA = orderMap.get(Number(a.id));
              const orderB = orderMap.get(Number(b.id));

              if (orderA === undefined && orderB === undefined)
                return Number(a.sort_order || 0) - Number(b.sort_order || 0);
              if (orderA === undefined) return 1;
              if (orderB === undefined) return -1;
              return Number(orderA) - Number(orderB);
            });
          },
          (error) => console.error('Error fetching user menu sort order:', error)
        );
      },
      (error) => console.error('Error fetching child menu:', error)
    );
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(this.menu_child_list, event.previousIndex, event.currentIndex);
    this.updateSortOrders();
  }

  updateSortOrders() {
    // Update sort_order for each item based on its new index (1-based)
    this.menu_child_list.forEach((item, index) => {
      item.sort_order = index + 1;
    });

    console.log('Sort orders updated:', this.menu_child_list);
  }

  saveSortOrder() {
    const parentId = this.model.parent_id;

    if (this.userMode) {
      this.apiService.post(
        'usersmenuaccess/userMenuSortOrder/' + this.userId,
        this.menu_child_list
      ).subscribe(
        (data: any) => {
          if (data.status === 'success') {
            this.toastr.success(data.message, 'Success');
            this.activeModal.close();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        (error) => {
          console.error('Error saving user menu sort order:', error);
          this.toastr.error('Error saving menu sort order', 'Error');
        }
      );
      return;
    }

    this.apiService.post(
      'menusettings/updateSortOrder/' + parentId,
      this.menu_child_list
    ).subscribe(
      (data: any) => {
        if (data.status === 'success') {
          this.toastr.success(data.message, 'Success');
          this.masterService.setDataList(data.data);
          this.modalService.close();
          this.activeModal.close();
        } else {
          this.toastr.error(data.message, 'Error');
        }
      },
      (error) => {
        console.error('Error updating menu sort order:', error);
        this.toastr.error('Error updating menu sort order', 'Error');
      }
    );
  }
}