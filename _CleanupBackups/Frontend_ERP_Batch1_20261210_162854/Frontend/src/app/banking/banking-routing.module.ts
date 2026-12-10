import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { IncomingPaymentsComponent } from './incoming-payments/incoming-payments.component';
import { AddIncomingComponent } from './incoming-payments/add-incoming/add-incoming.component';
import { OutgoingPaymentsComponent } from './outgoing-payments/outgoing-payments.component';
import { AddOutgoingComponent } from './outgoing-payments/add-outgoing/add-outgoing.component';
import { BankingReconcileComponent } from './banking-reconcile/banking-reconcile.component';
import { AddReconcileComponent } from './banking-reconcile/add-reconcile/add-reconcile.component';

const routes: Routes = [
  { path: 'incoming', component: IncomingPaymentsComponent },
  { path: 'incoming/add', component: AddIncomingComponent },
  { path: 'incoming/edit/:id', component: AddIncomingComponent },
  { path: 'outgoing', component: OutgoingPaymentsComponent },
  { path: 'outgoing/add', component: AddOutgoingComponent },
  { path: 'outgoing/edit/:id', component: AddOutgoingComponent },
  { path: 'reconcile', component: BankingReconcileComponent },
  { path: 'reconcile/add', component: AddReconcileComponent },
  { path: 'reconcile/edit/:id', component: AddReconcileComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class BankingRoutingModule { }
