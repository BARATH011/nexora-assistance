import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { JournalEntryComponent } from './journal-entry/journal-entry.component';
import { AddjournalComponent } from './journal-entry/addjournal/addjournal.component';
import { AddReconcileComponent } from '../banking/banking-reconcile/add-reconcile/add-reconcile.component';
import { GlAccountDeterminationComponent } from './gl-account-determination/gl-account-determination.component';
import { AddGlAccountDeterminationComponent } from './gl-account-determination/add-gl-account-determination/add-gl-account-determination.component';
import { PaymentsChkComponent } from './payments-chk/payments-chk.component';
import { AddPaymentsChkComponent } from './payments-chk/add-payments-chk/add-payments-chk.component';
import { ContraComponent } from './contra/contra.component';
import { AddContraComponent } from './contra/add-contra/add-contra.component';
import { StockOpeningComponent } from './stock-opening/stock-opening.component';
import { AddStockOpeningComponent } from './stock-opening/add-stock-opening/add-stock-opening.component';
import { GlOpeningComponent } from './gl-opening/gl-opening.component';
import { AddGlOpeningComponent } from './gl-opening/add-gl-opening/add-gl-opening.component';
import { InventoryCountingComponent } from './inventory-counting/inventory-counting.component';
import { AddInventoryCountingComponent } from './inventory-counting/add-inventory-counting/add-inventory-counting.component';
import { BpOpeningComponent } from './bp-opening/bp-opening.component';
import { AddBpOpeningComponent } from './bp-opening/add-bp-opening/add-bp-opening.component';
import { InternalReconciliationComponent } from './internal-reconciliation/internal-reconciliation.component';
import { AddReconciliationComponent } from './internal-reconciliation/add-reconciliation/add-reconciliation.component';

const routes: Routes = [
  { path: 'journal-entry', component: JournalEntryComponent },
  { path: 'journal-entry/add', component: AddjournalComponent },

  { path: 'reconcile/add', component: AddReconcileComponent },
  { path: 'gl-account-determination', component: GlAccountDeterminationComponent },
  { path: 'gl-account-determination/add', component: AddGlAccountDeterminationComponent },
  { path: 'payments-chk', component: PaymentsChkComponent },
  { path: 'payments-chk/add', component: AddPaymentsChkComponent },

  { path: 'contra', component: ContraComponent },
  { path: 'contra/add', component: AddContraComponent },
  { path: 'payments-chk/edit', component: AddPaymentsChkComponent },


  { path: 'stock-opening', component: StockOpeningComponent },
  { path: 'stock-opening/add', component: AddStockOpeningComponent },

  { path: 'gl-opening', component: GlOpeningComponent },
  { path: 'gl-opening/add', component: AddGlOpeningComponent },
  { path: 'bp-opening', component: BpOpeningComponent },
  { path: 'bp-opening/add', component: AddBpOpeningComponent },
   { path: 'bp-opening/edit/:id', component: AddBpOpeningComponent },

   { path: 'internal-reconciliation', component: InternalReconciliationComponent },
  { path: 'internal-reconciliation/add', component: AddReconciliationComponent },
  { path: 'internal-reconciliation/edit/:id', component: AddReconciliationComponent },

  { path: 'inventory-counting', component: InventoryCountingComponent },
  { path: 'inventory-counting/add', component: AddInventoryCountingComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class FinanceRoutingModule { }
