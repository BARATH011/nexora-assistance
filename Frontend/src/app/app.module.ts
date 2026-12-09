import { FetchcolumnComponent } from './settings/fetchcolumn/fetchcolumn.component';
import { Pipe } from '@angular/core';
// angular import
import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { AppRoutingModule } from './app-routing.module';
import { CommonModule } from '@angular/common';

import { ToastrModule } from 'ngx-toastr';
// project import
import { AppComponent } from './app.component';
//import { UsersComponent } from './users/users.component';
import { AddComponent } from './users/add/add.component';
import { ModalComponent } from './modal/modal.component';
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
import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';
import { AuthGuard } from './_guard/auth.guard';
import { AdditemComponent } from './masters/items/additem/additem.component';
import { DepartmentsComponent } from './masters/departments/departments.component';
import { ItemgroupComponent } from './masters/itemgroup/itemgroup.component';
import { ShippingtypesComponent } from './masters/shippingtypes/shippingtypes.component';
import { BusinesspartnerComponent } from './masters/businesspartner/businesspartner.component';
//import { AddpartnerComponent } from './masters/businesspartner/addpartner/addpartner.component';
import AuthSigninComponent from './demo/pages/authentication/auth-signin/auth-signin.component';
import { AddbranchComponent } from './masters/branch/addbranch/addbranch.component';
import { BranchComponent } from './masters/branch/branch.component';
import { DataTablesModule } from 'angular-datatables';
import { AdditemgroupComponent } from './masters/itemgroup/additemgroup/additemgroup.component';
import { UomgroupComponent } from './masters/uomgroup/uomgroup.component';
import { AdduomgroupComponent } from './masters/uomgroup/adduomgroup/adduomgroup.component';
import { AdddepartmentComponent } from './masters/departments/adddepartment/adddepartment.component';
import { ItemsComponent } from './masters/items/items.component';
import DashboardComponent from './demo/dashboard/dashboard.component';
import { PaymenttermsComponent } from './masters/paymentterms/paymentterms.component';
import { AddpaytermsComponent } from './masters/paymentterms/addpayterms/addpayterms.component';
import { AttachmentsComponent } from './masters/attachments/attachments.component';
import { AddwarehouseComponent } from './masters/warehouses/addwarehouse/addwarehouse.component';
import { WarehousesComponent } from './masters/warehouses/warehouses.component';
import { LocationComponent } from './masters/location/location.component';
import { StatesComponent } from './masters/states/states.component';
import { TreeNodeComponent } from './tree-node/tree-node.component';
import { AddcaComponent } from './masters/accounts/addca/addca.component';
import { AccountsComponent } from './masters/accounts/accounts.component';
import { EmployeesComponent } from './masters/employees/employees.component';
import { AddempComponent } from './masters/employees/addemp/addemp.component';
import { PositionsComponent } from './masters/positions/positions.component';
import { AddcostcenterComponent } from './masters/costcenter/addcostcenter/addcostcenter.component';
import { CostcenterComponent } from './masters/costcenter/costcenter.component';
import { AdduserComponent } from './masters/users/adduser/adduser.component';
import { AddenquiryComponent } from './sales/enquiry/addenquiry/addenquiry.component';
import { BpContactpersonComponent } from './masters/bp-contactperson/bp-contactperson.component';
import { SalesModule } from './sales/sales.module';
import { PurchaseModule } from './purchase/purchase.module';
import { TaxgroupComponent } from './masters/taxgroup/taxgroup.component';
import { MastersModule } from './masters/masters.module';
import { EnquiryComponent } from './sales/enquiry/enquiry.component';
import { NgbActiveModal, NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { ModalService } from './_services/modal.service';
import { SweetAlert2Module } from '@sweetalert2/ngx-sweetalert2';
import { ContextMenuComponent } from './context-menu/context-menu.component';
import { AddcompareComponent } from './purchase/comparequote/addcompare/addcompare.component';
import { FinanceModule } from './finance/finance.module';
import { AuthInterceptor } from './_interceptor/auth.interceptor';
import { NgIconsModule } from '@ng-icons/core';
import { ApprovalModule } from './approval/approval.module';
import { environment } from 'src/environments/environment';
//import { AuthInterceptor } from './_interceptor/auth.interceptor';
import { AngularFireModule } from '@angular/fire/compat';
import { AngularFireMessagingModule } from '@angular/fire/compat/messaging';
import { AlertmanagementModule } from './alertmanagement/alertmanagement.module';
import { NotificationComponent } from './alertmanagement/notification/notification.component';
import { RelativeTimePipe } from './_pipe/relative-time.pipe';
import { SubmenuUseraccessComponent } from './submenu-useraccess/submenu-useraccess.component';
import { DynamicTabsComponent } from './dynamic-tabs/dynamic-tabs.component';
import { ActivityComponent } from "./maintenance/activity/activity.component";
import { TabComponent } from './dynamic-tabs/tab/tab.component';
import { TabsComponent } from './dynamic-tabs/tabs/tabs.component';
import { TabContentComponent } from './dynamic-tabs/tab-content/tab-content.component';
import { UsersComponent } from './masters/users/users.component';
import { CompanyDetailsComponent } from './masters/company-details/company-details.component';
import { IndentComponent } from './purchase/indent/indent.component';
import { AddindentComponent } from './purchase/indent/addindent/addindent.component';
import { MaintenanceModule } from './maintenance/maintenance.module';
import { AddDistributionComponent } from "./maintenance/fuel-distribution/add-distribution/add-distribution.component";
import { ChangepasswordComponent } from './settings/changepassword/changepassword.component';
import { ProfileComponent } from './settings/profile/profile.component';
import { ViewtransferReqComponent } from './material/transfer-request/viewtransfer-req/viewtransfer-req.component';
import { TableListComponent } from './settings/table-list/table-list.component';
import { KeysPipe } from './settings/pipes/keys.pipe';
import { FetchqueryComponent } from './settings/fetchquery/fetchquery.component';

import { QuillModule } from 'ngx-quill';
import { SettingsModule } from './settings/settings.module';
import { LOCALE_ID } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeEn from '@angular/common/locales/en';
import localeIn from '@angular/common/locales/en-IN';
import { AddressesComponent } from './masters/businesspartner/addresses/addresses.component';

registerLocaleData(localeEn);
registerLocaleData(localeIn, 'en-IN');

import { ExcelUploadComponent } from './settings/excel-upload/excel-upload.component';
import { LoadingComponent } from './loading/loading.component';
import { AddConversionComponent } from './masters/uom-conversion/add-conversion/add-conversion.component';
import { UomConversionComponent } from './masters/uom-conversion/uom-conversion.component';
import { CrmModule } from './crm/crm.module';
import { CrmActivityComponent } from './crm/crm-activity/crm-activity.component';
import { OpportunityComponent } from './crm/opportunity/opportunity.component';
import { CampaignComponent } from './crm/campaign/campaign.component';
import { PdfViewerModule } from 'ng2-pdf-viewer';
import { NumberFormatPipe } from './_pipe/number-format.pipe';
import { JobworkModule } from './jobwork/jobwork.module';
import { EmployeeTypeComponent } from './masters/employee-type/employee-type.component';
import { AddEmployeeTypeComponent } from './masters/employee-type/add-employee-type/add-employee-type.component';
import { ServiceModule } from './service/service.module';
import { SubGroup1Component } from './masters/sub-group-1/sub-group-1.component';
import { AddSubGroup1Component } from './masters/sub-group-1/add-sub-group-1/add-sub-group-1.component';
import { SubGroup2Component } from './masters/sub-group-2/sub-group-2.component';
import { AddSubGroup2Component } from './masters/sub-group-2/add-sub-group-2/add-sub-group-2.component';
import { SubGroup3Component } from './masters/sub-group-3/sub-group-3.component';
import { AddSubGroup3Component } from './masters/sub-group-3/add-sub-group-3/add-sub-group-3.component';
import { NexoraLogoComponent } from './theme/shared/components/nexora-logo/nexora-logo/nexora-logo.component';
import { NetworkIndicatorComponent } from './theme/shared/components/network-indicator/network-indicator.component';
import { NexoraAiChatbotComponent } from './nexora-ai-chatbot/nexora-ai-chatbot.component';
import { DatabaseConnectionsComponent } from './database-connections/database-connections.component';
import { DatameshExplorerComponent } from './datamesh-explorer/datamesh-explorer.component';
@NgModule({
  declarations: [
    LoadingComponent,
    TabComponent,
    TabsComponent,
    TabContentComponent,
    //  DashboardComponent,
    DynamicTabsComponent,
    NotificationComponent,

    AddcostcenterComponent,
    AdduserComponent,
    AddempComponent,
    AppComponent,

    AddcaComponent,
    AddwarehouseComponent,
    AddpaytermsComponent,


    AdddepartmentComponent,
    AddEmployeeTypeComponent,
    AdduomgroupComponent,
    AdditemgroupComponent,
    AddbranchComponent,
    AdditemComponent,
    SubGroup1Component,
    AddSubGroup1Component,
    SubGroup2Component,
    AddSubGroup2Component,
    SubGroup3Component,
    AddSubGroup3Component,
    //CompanyDetailsComponent,
    ShippingtypesComponent,
    //BusinesspartnerComponent,
    //AddpartnerComponent,
    TaxgroupComponent,

    //-------purchase component------------
    //IndentComponent,
    //AddindentComponent,

    // EnquiryComponent,
    // AddenquiryComponent,

    CrmActivityComponent,
    OpportunityComponent,
    CampaignComponent,

    UsersComponent,
    DepartmentsComponent,
    EmployeeTypeComponent,
    BranchComponent,
    ShippingtypesComponent,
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
    ViewtransferReqComponent,
    TableListComponent,
    KeysPipe,
    FetchcolumnComponent,
    FetchqueryComponent,
    ExcelUploadComponent,
    //NumberFormatPipe,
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
    MastersModule,
    SharedModule,
    PurchaseModule,
    SalesModule,
    MaintenanceModule,
    FinanceModule,
    ApprovalModule,
    JobworkModule,
    AlertmanagementModule,
    SettingsModule,
    ServiceModule,
    CrmModule,
    RelativeTimePipe,
    NgbModule,
    BrowserAnimationsModule,
    ToastrModule.forRoot(),
    SweetAlert2Module.forRoot(),
    AngularFireModule.initializeApp(environment.firebaseConfig),
    AngularFireMessagingModule,
    ActivityComponent,
    QuillModule.forRoot(), // Initialize ngx-quill
    NexoraLogoComponent,
    NetworkIndicatorComponent,
    NexoraAiChatbotComponent,
    DatabaseConnectionsComponent,
    DatameshExplorerComponent

  ],
  exports: [
    DynamicTabsComponent,
    LoadingComponent,
    //NumberFormatPipe
  ],
  providers: [NavigationItem, DashboardComponent, AuthGuard, BranchComponent,
    UomgroupComponent, DepartmentsComponent, EmployeeTypeComponent, BusinesspartnerComponent,
    ItemsComponent, PaymenttermsComponent, WarehousesComponent, LocationComponent, StatesComponent,
    AdditemComponent, AccountsComponent, EmployeesComponent, PositionsComponent, CostcenterComponent, AddcostcenterComponent, AdduserComponent,
    BpContactpersonComponent, TaxgroupComponent, AddressesComponent,
    NgbActiveModal, ModalService, ContextMenuComponent, SubmenuUseraccessComponent, DynamicTabsComponent, UomConversionComponent,
    MastersModule,
    PurchaseModule,
    SalesModule,
    FinanceModule,
    JobworkModule,
    MaintenanceModule,
    SettingsModule,
    //NumberFormatPipe,
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    { provide: LOCALE_ID, useValue: 'en-GB' },
  ],
  bootstrap: [AppComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class AppModule { }