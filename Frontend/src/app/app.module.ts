import { Pipe, CUSTOM_ELEMENTS_SCHEMA, NgModule, LOCALE_ID } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { CommonModule, registerLocaleData } from '@angular/common';
import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';
import localeEn from '@angular/common/locales/en';
import localeIn from '@angular/common/locales/en-IN';

import { ToastrModule } from 'ngx-toastr';
import { DataTablesModule } from 'angular-datatables';
import { NgbActiveModal, NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { SweetAlert2Module } from '@sweetalert2/ngx-sweetalert2';
import { NgIconsModule } from '@ng-icons/core';
import { AngularFireModule } from '@angular/fire/compat';
import { AngularFireMessagingModule } from '@angular/fire/compat/messaging';
import { QuillModule } from 'ngx-quill';
import { PdfViewerModule } from 'ng2-pdf-viewer';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { SharedModule } from './theme/shared/shared.module';
import { GuestComponent } from './theme/layout/guest/guest.component';
import { AdminComponent } from './theme/layout/admin/admin.component';
import { ConfigurationComponent } from './theme/layout/admin/configuration/configuration.component';
import { NavBarComponent } from './theme/layout/admin/nav-bar/nav-bar.component';
import { NavigationComponent } from './theme/layout/admin/navigation/navigation.component';
import { NavLeftComponent } from './theme/layout/admin/nav-bar/nav-left/nav-left.component';
import { NavRightComponent } from './theme/layout/admin/nav-bar/nav-right/nav-right.component';
import { NavContentComponent } from './theme/layout/admin/navigation/nav-content/nav-content.component';
import { NavLogoComponent } from './theme/layout/admin/navigation/nav-logo/nav-logo.component';
import { NavCollapseComponent } from './theme/layout/admin/navigation/nav-content/nav-collapse/nav-collapse.component';
import { NavGroupComponent } from './theme/layout/admin/navigation/nav-content/nav-group/nav-group.component';
import { NavItemComponent } from './theme/layout/admin/navigation/nav-content/nav-item/nav-item.component';
import { NavSearchComponent } from './theme/layout/admin/nav-bar/nav-left/nav-search/nav-search.component';
import { NavigationItem } from './theme/layout/admin/navigation/navigation';
import { ToggleFullScreenDirective } from './theme/shared/components/full-screen/toggle-full-screen';
import { AuthGuard } from './_guard/auth.guard';
import { AuthInterceptor } from './_interceptor/auth.interceptor';
import { ModalService } from './_services/modal.service';
import { ContextMenuComponent } from './context-menu/context-menu.component';
import { RelativeTimePipe } from './_pipe/relative-time.pipe';
import { DynamicTabsComponent } from './dynamic-tabs/dynamic-tabs.component';
import { TabComponent } from './dynamic-tabs/tab/tab.component';
import { TabsComponent } from './dynamic-tabs/tabs/tabs.component';
import { TabContentComponent } from './dynamic-tabs/tab-content/tab-content.component';
import { TreeNodeComponent } from './tree-node/tree-node.component';
import { NotificationComponent } from './alertmanagement/notification/notification.component';
import DashboardComponent from './demo/dashboard/dashboard.component';
import { SettingsModule } from './settings/settings.module';
import { ChangepasswordComponent } from './settings/changepassword/changepassword.component';
import { ProfileComponent } from './settings/profile/profile.component';
import { TableListComponent } from './settings/table-list/table-list.component';
import { KeysPipe } from './settings/pipes/keys.pipe';
import { FetchcolumnComponent } from './settings/fetchcolumn/fetchcolumn.component';
import { FetchqueryComponent } from './settings/fetchquery/fetchquery.component';
import { ExcelUploadComponent } from './settings/excel-upload/excel-upload.component';
import { LoadingComponent } from './loading/loading.component';
import { NexoraLogoComponent } from './theme/shared/components/nexora-logo/nexora-logo/nexora-logo.component';
import { NetworkIndicatorComponent } from './theme/shared/components/network-indicator/network-indicator.component';
import { NexoraAiChatbotComponent } from './nexora-ai-chatbot/nexora-ai-chatbot.component';
import { DatabaseConnectionsComponent } from './database-connections/database-connections.component';
import { DatameshExplorerComponent } from './datamesh-explorer/datamesh-explorer.component';
import { environment } from 'src/environments/environment';

registerLocaleData(localeEn);
registerLocaleData(localeIn, 'en-IN');

@NgModule({
  declarations: [
    AppComponent,
    LoadingComponent,
    TabComponent,
    TabsComponent,
    TabContentComponent,
    DynamicTabsComponent,
    NotificationComponent,
    TreeNodeComponent,
    GuestComponent,
    AdminComponent,
    ConfigurationComponent,
    NavBarComponent,
    NavigationComponent,
    NavLeftComponent,
    NavRightComponent,
    NavContentComponent,
    NavLogoComponent,
    NavCollapseComponent,
    NavGroupComponent,
    NavItemComponent,
    NavSearchComponent,
    ToggleFullScreenDirective,
    ChangepasswordComponent,
    ProfileComponent,
    TableListComponent,
    KeysPipe,
    FetchcolumnComponent,
    FetchqueryComponent,
    ExcelUploadComponent,
  ],
  imports: [
    DashboardComponent,
    DataTablesModule,
    HttpClientModule,
    CommonModule,
    BrowserModule,
    PdfViewerModule,
    AppRoutingModule,
    FormsModule,
    ReactiveFormsModule,
    SharedModule,
    SettingsModule,
    RelativeTimePipe,
    NgbModule,
    BrowserAnimationsModule,
    ToastrModule.forRoot(),
    SweetAlert2Module.forRoot(),
    AngularFireModule.initializeApp(environment.firebaseConfig),
    AngularFireMessagingModule,
    QuillModule.forRoot(),
    NexoraLogoComponent,
    NetworkIndicatorComponent,
    NexoraAiChatbotComponent,
    DatabaseConnectionsComponent,
    DatameshExplorerComponent,
  ],
  exports: [
    DynamicTabsComponent,
    LoadingComponent,
  ],
  providers: [
    NavigationItem,
    DashboardComponent,
    AuthGuard,
    NgbActiveModal,
    ModalService,
    ContextMenuComponent,
    DynamicTabsComponent,
    SettingsModule,
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    { provide: LOCALE_ID, useValue: 'en-GB' },
  ],
  bootstrap: [AppComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class AppModule {}
