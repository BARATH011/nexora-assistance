// angular import
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

// project import
import { CardComponent } from './components/card/card.component';
import { BreadcrumbsComponent } from './components/breadcrumbs/breadcrumbs.component';
import { SpinnerComponent } from './components/spinner/spinner.component';

// bootstrap import
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { NgbCollapseModule } from '@ng-bootstrap/ng-bootstrap';

// third party
import { NgScrollbarModule } from 'ngx-scrollbar';
import { ModalComponent } from 'src/app/modal/modal.component';
import { AttachmentsComponent } from 'src/app/masters/attachments/attachments.component';
import { DateFormatPipe } from 'src/app/_pipe/date-format.pipe';
import { SelectBoxComponent } from './components/select-box/select-box.component';
import { DataTableComponent } from './components/data-table/data-table.component';
import { CommonFilterComponent } from 'src/app/common-filter/common-filter.component';
import { DynamicDatatableComponent } from './components/dynamic-datatable/dynamic-datatable.component';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { RelationshipMapComponent } from 'src/app/reports/relationship-map/relationship-map.component';
import { SearchDropdownComponent } from './components/search-dropdown/search-dropdown.component';
import { SubmenuUseraccessComponent } from 'src/app/submenu-useraccess/submenu-useraccess.component'
import { DynamicTablesComponent } from './components/dynamic-tables/dynamic-tables.component';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { IndianCurrencyPipe } from 'src/app/_pipe/indian-currency.pipe';
import { FormatOnBlurDirective } from 'src/app/_directive/format-on-blur.directive';
import { DisableAutocompleteDirective } from 'src/app/_directive/disable-autocomplete.directive';
import { FileUploadModalComponent } from 'src/app/masters/businesspartner/file-upload-modal/file-upload-modal.component';
//import { DynamicTabsComponent } from 'src/app/dynamic-tabs/dynamic-tabs.component';
import { CopyToModule } from 'src/app/_services/copy-to.service';
import { SelectSourceItemsComponent } from './components/select-source-items/select-source-items/select-source-items.component';
import { SpareItemsModalComponent } from 'src/app/service/service-call/spare-items-modal/spare-items-modal.component';
import { NexoraLogoComponent } from './components/nexora-logo/nexora-logo/nexora-logo.component';
import { MaxPostingDateDirective } from 'src/app/_directive/max-posting-date.directive';
import { SapMultiPasteDirective } from 'src/app/_directive/sap-multi-paste.directive';
import { FormValidationAlertDirective } from 'src/app/_directive/form-validation-alert.directive';

@NgModule({
  declarations: [SpinnerComponent, ModalComponent, AttachmentsComponent, DateFormatPipe, SelectBoxComponent, DataTableComponent,
    DynamicDatatableComponent, CommonFilterComponent, ContextMenuComponent, SubmenuUseraccessComponent, RelationshipMapComponent, SearchDropdownComponent, 
    DynamicTablesComponent, 
    SpareItemsModalComponent,
    FormatOnBlurDirective,
    NumberFormatPipe,
    IndianCurrencyPipe,
    DisableAutocompleteDirective,
    FileUploadModalComponent,
    SelectSourceItemsComponent,
    MaxPostingDateDirective,
    SapMultiPasteDirective
    //DynamicTabsComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    CardComponent,
    NgbModule,
    NgScrollbarModule,
    NgbCollapseModule,
    BreadcrumbsComponent,
    CopyToModule,
    NexoraLogoComponent,
    FormValidationAlertDirective

  ],
  exports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    CardComponent,
    SpinnerComponent,
    NgbModule,
    NgScrollbarModule,
    NgbCollapseModule,
    BreadcrumbsComponent,
    SpareItemsModalComponent,
    ModalComponent,
    AttachmentsComponent,
    DateFormatPipe,
    NumberFormatPipe,
    IndianCurrencyPipe,
    FormatOnBlurDirective,
    SelectBoxComponent,
    DataTableComponent,
    DynamicTablesComponent,
    DynamicDatatableComponent,
    CommonFilterComponent,
    ContextMenuComponent,
    SubmenuUseraccessComponent,
    RelationshipMapComponent,
    SearchDropdownComponent,
    DisableAutocompleteDirective,
    FileUploadModalComponent,
    SelectSourceItemsComponent,
    MaxPostingDateDirective,
    SapMultiPasteDirective,
    // DynamicTabsComponent,
    CopyToModule,
    NexoraLogoComponent,
    FormValidationAlertDirective

  ],
  providers: [IndianCurrencyPipe]
})
export class SharedModule { }
