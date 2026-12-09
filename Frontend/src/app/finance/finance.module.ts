import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { FinanceRoutingModule } from './finance-routing.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { SharedModule } from '../theme/shared/shared.module';
import { JournalEntryComponent } from './journal-entry/journal-entry.component';
import { ViewjournalComponent } from './journal-entry/viewjournal/viewjournal.component';
import { ViewcontraComponent } from './contra/viewcontra/viewcontra.component';


@NgModule({
  declarations: [
      ViewjournalComponent,
      ViewcontraComponent,
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    SharedModule,
    FinanceRoutingModule
  ]
})
export class FinanceModule { }
