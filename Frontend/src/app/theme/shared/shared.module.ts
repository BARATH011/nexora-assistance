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
import { DateFormatPipe } from 'src/app/_pipe/date-format.pipe';
import { SelectBoxComponent } from './components/select-box/select-box.component';
import { DataTableComponent } from './components/data-table/data-table.component';
import { CommonFilterComponent } from 'src/app/common-filter/common-filter.component';
import { DynamicDatatableComponent } from './components/dynamic-datatable/dynamic-datatable.component';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { SearchDropdownComponent } from './components/search-dropdown/search-dropdown.component';
import { DynamicTablesComponent } from './components/dynamic-tables/dynamic-tables.component';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { IndianCurrencyPipe } from 'src/app/_pipe/indian-currency.pipe';
import { FormatOnBlurDirective } from 'src/app/_directive/format-on-blur.directive';
import { DisableAutocompleteDirective } from 'src/app/_directive/disable-autocomplete.directive';
import { CopyToModule } from 'src/app/_services/copy-to.service';
import { SelectSourceItemsComponent } from './components/select-source-items/select-source-items/select-source-items.component';
import { NexoraLogoComponent } from './components/nexora-logo/nexora-logo/nexora-logo.component';
import { MaxPostingDateDirective } from 'src/app/_directive/max-posting-date.directive';
import { SapMultiPasteDirective } from 'src/app/_directive/sap-multi-paste.directive';
import { FormValidationAlertDirective } from 'src/app/_directive/form-validation-alert.directive';

@NgModule({
  declarations: [SpinnerComponent, ModalComponent, DateFormatPipe, SelectBoxComponent, DataTableComponent,
    DynamicDatatableComponent, CommonFilterComponent, ContextMenuComponent, SearchDropdownComponent,
    DynamicTablesComponent,
    FormatOnBlurDirective,
    NumberFormatPipe,
    IndianCurrencyPipe,
    DisableAutocompleteDirective,
    SelectSourceItemsComponent,
    MaxPostingDateDirective,
    SapMultiPasteDirective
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
    ModalComponent,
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
    SearchDropdownComponent,
    DisableAutocompleteDirective,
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
