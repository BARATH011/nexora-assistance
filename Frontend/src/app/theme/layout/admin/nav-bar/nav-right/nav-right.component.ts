// angular import
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from 'src/app/_services/auth.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ChangeCompanyComponent } from 'src/app/masters/company-details/change-company/change-company.component';
import { TableListComponent } from 'src/app/settings/table-list/table-list.component';
import { ExcelUploadComponent } from 'src/app/settings/excel-upload/excel-upload.component';

import { ApiService } from 'src/app/_services/api.service';
import { ThemeService } from 'src/app/_services/theme.service';
import { TranslationService, LanguageOption } from 'src/app/_services/translation.service';
import { MenuSortOrderComponent } from 'src/app/settings/websettings/menu-sort-order/menu-sort-order.component';
import { ModalMinimizeService } from 'src/app/_services/modal-minimize.service';
import { IdleTimeoutService } from 'src/app/_services/idle-timeout.service';

@Component({
  selector: 'app-nav-right',
  templateUrl: './nav-right.component.html',
  styleUrls: ['./nav-right.component.scss'],
})
export class NavRightComponent implements OnInit {
  currentUser: any = {};
  modalRef: any;
  db_name: string;
  menuSortingOrderAccess: boolean = false;
  spareListPageAccess: boolean = false;
  faqAccess: any = null;
  isDark = false;
  currentLang = 'EN';
  departmentName: string = '';
  languages: LanguageOption[] = [];
  palettes: any[] = [];
  currentPalette = 'blue-green';
  // departmentName: string = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private toastr: ToastrService,
    private authService: AuthService,
    private userAccessService: UserAccessService,
    private tabService: TabService,
    private modalService: ModalService,
    private apiService: ApiService,
    private themeService: ThemeService,
    private translationService: TranslationService,
    private modalMinimizeService: ModalMinimizeService,
    private idleTimeoutService: IdleTimeoutService,
  ) {
    this.currentUser = this.tabService.getUserDetails();
    console.log('currentUser:', this.currentUser);
    const dbName = localStorage.getItem('db_name') ?? '';
    this.db_name = dbName.endsWith('live_db') ? 'Live' : 'Demo';
    this.getMenuSortingAccess();
    this.getDepartmentName(); 
    this.isDark = this.themeService.getMode() === 'dark';
    this.palettes = this.themeService.palettes;
    this.currentPalette = this.themeService.getPalette();
    this.languages = this.translationService.supportedLanguages;
    this.currentLang = this.translationService.getCurrentLang();
    this.translationService.currentLang$.subscribe(lang => {
      this.currentLang = lang;
    });
  }

  ngOnInit(): void {
    this.translationService.init();
  }

  toggleDarkMode() {
    this.isDark = this.themeService.toggleMode() === 'dark';
  }

  setPalette(name: string) {
    this.themeService.setPalette(name);
    this.currentPalette = name;
  }

  openThemeSettings() {
    this.tabService.changeMenuType('Theme Settings', '', '/settings/colors');
  }

  setLanguage(code: string) {
    this.translationService.setLanguage(code);
  }

  onLogout() {
    this.authService.logout()
      .subscribe(
        data => {
          console.log('data :', data.data);
          if (data.status == 'success') {
            this.modalMinimizeService.clearAll();
            this.idleTimeoutService.stop();
            this.tabService.clearSavedTabs();
            localStorage.removeItem('jwt');
            localStorage.clear();
            this.userAccessService.clearUserPermissions();
            this.toastr.success("Logout Successfully.", 'Success');
            this.router.navigate(['auth/signin']);
          }
        });
  }

  changemenu(title, url) {
    this.tabService.changeMenuType(title, '', url)
  }

  changeCompany() {
    this.modalRef = this.modalService.showStaticModal('md', 'Add Item', ChangeCompanyComponent);
  }

  TableList() {
    this.modalRef = this.modalService.showStaticModal('md', 'Add Item', TableListComponent);
  }

  ExcelUpload() {
    this.modalRef = this.modalService.showStaticModal('md', 'Add Item', ExcelUploadComponent);
  }

  openMenuSortingOrder() {
    const userId = this.currentUser?.id;
    const modalRef = this.modalService.showStaticModal(
      'lg',
      'Menu Sorting Order',
      MenuSortOrderComponent
    );
    modalRef.componentInstance.userMode = true;
    modalRef.componentInstance.userId = userId;
  }

  getMenuSortingAccess() {
    const userId = this.currentUser?.id;

    if (!userId) {
      this.menuSortingOrderAccess = false;
      this.spareListPageAccess = false;
      return;
    }

    this.apiService.get(
      'usersmenuaccess/menuSortingAccess/' + userId
    ).subscribe(
      (data: any) => {
        this.menuSortingOrderAccess =
          data?.data?.menu_sorting_order === true ||
          data?.data?.menu_sorting_order === 1;
        this.spareListPageAccess =
          data?.data?.spare_list_access === true ||
          data?.data?.spare_list_access === 1;
        this.faqAccess = data?.faq_access || null;
      },
      error => {
        console.error('Error fetching Menu Sorting Order access', error);
        this.menuSortingOrderAccess = false;
        this.spareListPageAccess = false;
        this.faqAccess = null;
      }
    );
  }
  getDepartmentName() {
    const deptId = this.currentUser?.department_id;
    if (!deptId) { return; }

    this.apiService.get('department/' + deptId).subscribe(
      (res: any) => {
        this.departmentName = res?.data?.name || '';
      },
      error => {
        console.error('Error fetching department', error);
        this.departmentName = '';
      }
    );
  }
}