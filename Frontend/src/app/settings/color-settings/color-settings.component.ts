import { Component, ElementRef, Input, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { DattaConfig } from 'src/app/app-config';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ThemeService } from 'src/app/_services/theme.service';
import { LoadingService } from 'src/app/_services/loading.service';

@Component({
  selector: 'app-color-settings',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './color-settings.component.html',
  styleUrl: './color-settings.component.scss'
})
export class ColorSettingsComponent implements OnInit {

  model: any = {
    menuBackground: '',
    menuTextColor: '',
    submenuBackground: '',
    menuActiveColor: '',
    headerBackground: '',
    headerTextColor: '',

    tableHeaderBackground: '',
    tableHeaderTextColor: '',
  };
  loading: any = false;

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  // ── Theme palette (from version 1) ────────────────────────────────────
  palettes = this.themeService.palettes;
  currentPalette = this.themeService.getPalette();

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private mService: NgbModal,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private loadingService: LoadingService,
    private themeService: ThemeService
  ) { }

  ngOnInit(): void {
    const theme = JSON.parse(localStorage.getItem('theme'));
    if (theme) {
      this.model = {
        menuBackground: theme['menu-dark-background'],
        menuTextColor: theme['menu-dark-text-color'],
        menuActiveColor: theme['menu-active-color'],
        submenuBackground: theme['submenu-background'],
        headerBackground: theme['header-dark-background'],
        headerTextColor: theme['header-dark-text-color'],

        tableHeaderBackground: theme['table-header-background'],
        tableHeaderTextColor: theme['table-header-text-color'],
      };
    } else {
      this.getThemeSettings();
    }
  }

  getThemeSettings() {
    this.apiService.get('themesettings')
      .subscribe(
        data => {
          // console.log(data.message);
          this.model = data.data;
          // console.log('this.dataList:' + JSON.stringify(this.dataList));
        });
  }

  /** Apply a named palette (from version 1). */
  applyPalette(name: string): void {
    this.themeService.setPalette(name);
    this.currentPalette = name;
  }

  saveGeneralSetting(f: NgForm) {
    this.loadingService.show();
    this.apiService.post('settings/updateThemeSettings', this.model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.themeService.setTheme({
              'menu-dark-background': this.model.menuBackground,
              'menu-dark-text-color': this.model.menuTextColor,
              'menu-active-color': this.model.menuActiveColor,
              'submenu-background': this.model.submenuBackground,
              'header-dark-background': this.model.headerBackground,
              'header-dark-text-color': this.model.headerTextColor,
              'table-header-background': this.model.tableHeaderBackground,
              'table-header-text-color': this.model.tableHeaderTextColor,
            });
          } else {
            this.toastr.success(data.message, 'Error');
          }
          this.loadingService.hide();
        },
        error => {
          console.error(error);
          this.loadingService.hide();
        }
      );

    // this.loading = true;
    // this.errors = []; // Clear errors

    // const formData = new FormData(); // Initialize FormData object

    // console.log("this.settingsData:", this.settingsData)
    // // Append additional data to the FormData object

    // formData.append("app_title", this.settingsData.app_title);
    // formData.append("currency", this.settingsData.currency);
    // // Append the file to the FormData object
    // if (this.selectedFile) {
    //   formData.append("file", this.selectedFile); // Assuming `this.selectedFile` is set to the file object
    // }
    // // Log formData for debugging purposes
    // console.log("FormData:", formData);
    // let app_name = this.settingsData.app_name;
    // let app_title = this.settingsData.app_title;
    // let currency = this.settingsData.currency;
    // let file = this.selectedFile;
    // formData.append("app_name", app_name);
    // let url = `settings/updateGeneral`;

    // // Make the POST request with the FormData
    // this.apiService.post(url, { app_title, app_name, currency }).subscribe(
    //   data => {
    //     this.loading = false;
    //     if (data.status == "success") {
    //       this.toastr.success(data.message, 'Success');
    //       this.settingsData = data.data;
    //       // Clear the file input field after successful upload
    //       if (this.fileInput) {
    //         this.fileInput.nativeElement.value = '';
    //       }
    //     } else {
    //       this.toastr.error(data.message, 'Error');
    //     }
    //   },
    //   error => {
    //     this.loading = false;
    //     this.toastr.error('An error occurred during the upload', 'Error');
    //   }
    // );
  }

  applyDarkTheme(): void {
    this.model = {
      menuBackground: '#113399',
      menuTextColor: '#ffffff',
      menuActiveColor: '#1dd8cd',
      submenuBackground: '#113399',
      headerBackground: '#113399',
      headerTextColor: '#ffffff',

      tableHeaderBackground: '#113399',
      tableHeaderTextColor: '#ffffff'
    }
    this.themeService.setTheme({
      'menu-dark-background': this.model.menuBackground,
      'menu-dark-text-color': this.model.menuTextColor,
      'menu-active-color': this.model.menuActiveColor,
      'submenu-background': this.model.submenuBackground,
      'header-dark-background': this.model.headerBackground,
      'header-dark-text-color': this.model.headerTextColor,
      'table-header-background': this.model.tableHeaderBackground,
      'table-header-text-color': this.model.tableHeaderTextColor,
    });

    // this.themeService.setTheme({
    //   'menu-dark-background': '#113399',
    //   'menu-dark-text-color': '#ffffff',
    //   'menu-active-color': '#1dd8cd',
    //   'submenu-background': '#113399',
    //   'header-dark-background': '#113399',
    //   'header-dark-text-color': '#ffffff',

    //   'table-header-background': '#113399',
    //   'table-header-text-color': '#ffffff',
    // });
  }

  applyLightTheme(): void {
    this.model = {
      menuBackground: '#ffffff',
      menuTextColor: '#000000',
      menuActiveColor: '#ec400b',
      submenuBackground: '#ffffff',
      headerBackground: '#ffffff',
      headerTextColor: '#000000',

      tableHeaderBackground: '#113399',
      tableHeaderTextColor: '#ffffff'
    }

    this.themeService.setTheme({
      'menu-dark-background': this.model.menuBackground,
      'menu-dark-text-color': this.model.menuTextColor,
      'menu-active-color': this.model.menuActiveColor,
      'submenu-background': this.model.submenuBackground,
      'header-dark-background': this.model.headerBackground,
      'header-dark-text-color': this.model.headerTextColor,
      'table-header-background': this.model.tableHeaderBackground,
      'table-header-text-color': this.model.tableHeaderTextColor,
    });

    // this.themeService.setTheme({
    //   'menu-dark-background': 'ffffff',
    //   'menu-dark-text-color': '#000000',
    //   'menu-active-color': '#ec400b',
    //   'submenu-background': '#ffffff',
    //   'header-dark-background': '#ffffff',
    //   'header-dark-text-color': '#000000',
    //   'table-header-background': '#113399',
    //   'table-header-text-color': '#ffffff',
    // });
  }
}