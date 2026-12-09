import { Component, OnInit, Input, ViewChild, ElementRef, ChangeDetectorRef } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { AddjournalComponent } from '../../journal-entry/addjournal/addjournal.component';
import { AddIncomingComponent } from '../../../banking/incoming-payments/add-incoming/add-incoming.component';
import { AddOutgoingComponent } from '../../../banking/outgoing-payments/add-outgoing/add-outgoing.component';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { ReconciliationHandoffService } from 'src/app/_services/reconciliation-handoff.service';

@Component({
  selector: 'app-add-reconciliation',
  standalone: true,
  imports: [SharedModule],
  providers: [NumberFormatPipe],
  templateUrl: './add-reconciliation.component.html',
  styleUrls: ['./add-reconciliation.component.scss']
})
export class AddReconciliationComponent implements OnInit {

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  @ViewChild('f') ngForm!: NgForm;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;

  btnName = 'Save';
  loading = false;
  editMode = false;
  viewOnly = false;
  id = '';
  searchIconActive = false;

  model: any = {
    id: '',
    reconcile_no: '',
    bp_type: '',
    bp_id: '',
    bp_name: '',
    reconciliation_currency: 'Omani Rial',
    reconciliation_date: '',
    review_notes: '',
    total_reconciled: 0.000,
    total_balance_due: 0.000,
    items: []
  };

  currency_list: any[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private apiService: ApiService,
    private toastr: ToastrService,
    private alertService: AlertService,
    private mService: NgbModal,
    private tabService: TabService,
    private iconButtonService: IconButtonService,
    private cdr: ChangeDetectorRef,
    private reconciliationHandoff: ReconciliationHandoffService
  ) { }

  ngOnInit(): void {
    let today = new Date().toISOString().slice(0, 10);
    this.model.reconciliation_date = today;
    this.getDropdownData();
    const handoff = this.reconciliationHandoff.consume();
    if (handoff && handoff.bp_id) {
      this.model.bp_id = handoff.bp_id;
      this.model.bp_type = handoff.bp_type;
      this.model.bp_name = handoff.bp_name;
      this.editMode = true;

      this.loadRealTransactionsForBP(this.model.bp_type, this.model.bp_id);
    }

    this.route.params.subscribe(params => {
      this.id = params['id'] || '';

      if (!this.id && this.itemId) {
        this.id = this.itemId.toString();
      }

      if (this.id && this.id !== '0') {
        this.viewOnly = true;
        this.btnName = 'Close';
        this.loadReconciliation(this.id);
      } else {
        this.editMode = true;
      }
    });
  }

  getDropdownData(): void {
    this.apiService.get('common/getDropdownData').subscribe(
      (data: any) => {
        if (data && data.data) {
          this.currency_list = data.data.currency_list || [];

          // ============================================================
          // SET INR AS DEFAULT CURRENCY
          // ============================================================
          if (this.currency_list.length > 0) {
            // Find INR from currency list
            const inrCurrency = this.currency_list.find((c: any) =>
              c.name === 'INR' || c.code === 'INR' || c.id === 9
            );

            if (inrCurrency) {
              this.model.reconciliation_currency = inrCurrency.name;
            } else {
              // If INR not found, use first currency
              this.model.reconciliation_currency = this.currency_list[0].name;
            }
          }

          this.cdr.detectChanges();
        }
      },
      (error: any) => {
        console.error('Error fetching dropdown data:', error);
      }
    );
  }

  loadReconciliation(id: string): void {
    this.apiService.get(`internal-reconciliation/${id}`).subscribe(
      (res: any) => {
        if (res && res.data) {
          this.model = res.data;
          if (this.model.items) {
            this.model.items = this.model.items.map((item: any) => {
              const balance = parseFloat(item.balance_due || 0);
              const amt = parseFloat(item.amount_to_reconcile || 0);
              const debit = item.debit !== undefined ? item.debit : (balance > 0 ? balance : (amt > 0 ? amt : 0));
              const credit = item.credit !== undefined ? item.credit : (balance < 0 ? Math.abs(balance) : (amt < 0 ? Math.abs(amt) : 0));
              return {
                ...item,
                debit,
                credit
              };
            });
          }
          this.calculateTotals();
        } else {
          this.toastr.error('Reconciliation record not found', 'Error');
          this.back();
        }
        this.cdr.detectChanges();
      },
      (err: any) => {
        console.error('Error loading reconciliation:', err);
        this.toastr.error('Failed to load reconciliation details.', 'Error');
        this.back();
      }
    );
  }

  toggleSearchIcon(active: boolean): void {
    this.searchIconActive = active;
  }

  onBpTypeChange(): void {
    this.model.bp_id = '';
    this.model.bp_name = '';
    this.model.items = [];
    this.calculateTotals();
  }

  openAddModal(type: string): void {
    if (this.viewOnly) return;

    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };

    if (type === 'customer') {
      if (!this.model.bp_type) {
        this.toastr.warning('Please select Type (Customer, Supplier, or Account) first.', 'Warning');
        return;
      }

      if (this.model.bp_type === 'Account') {
        const modalRef = this.mService.open(FindcaComponent, modalOptions);
        modalRef.componentInstance.modalRef = modalRef;
        modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
          this.model.bp_id = item.id;
          this.model.bp_name = (item.account_no ? item.account_no + ' - ' : '') + (item.account_name || '');

          const inrCurrency = this.currency_list.find((c: any) =>
            c.name === 'INR' || c.code === 'INR' || c.id === 9
          );
          if (inrCurrency) {
            this.model.reconciliation_currency = inrCurrency.name;
          } else if (this.currency_list.length > 0) {
            this.model.reconciliation_currency = this.currency_list[0].name;
          }

          this.loadRealTransactionsForBP(this.model.bp_type, item.id);
          modalRef.close();
          this.cdr.detectChanges();
        });
        return;
      }

      let partnerType = 'Customer';
      if (this.model.bp_type === 'Customer') {
        partnerType = 'Customer';
      } else if (this.model.bp_type === 'Supplier') {
        partnerType = 'supplier_vendor';
      }

      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = partnerType;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.bp_id = item.id;
        this.model.bp_name = item.name;

        // ============================================================
        // SET CURRENCY TO INR BY DEFAULT (IGNORE BP CURRENCY)
        // ============================================================
        // Always set to INR regardless of BP currency
        const inrCurrency = this.currency_list.find((c: any) =>
          c.name === 'INR' || c.code === 'INR' || c.id === 9
        );

        if (inrCurrency) {
          this.model.reconciliation_currency = inrCurrency.name;
        } else if (this.currency_list.length > 0) {
          this.model.reconciliation_currency = this.currency_list[0].name;
        }

        this.loadRealTransactionsForBP(this.model.bp_type, item.id);
        modalRef.close();
        this.cdr.detectChanges();
      });
    }
    else if (type === 'journal_entry') {
      modalOptions = {
        keyboard: false,
        size: 'xl'
      };
      const modalRef = this.mService.open(AddjournalComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.modelType = 'Model';
      modalRef.componentInstance.title = 'Add Journal Entry';
      modalRef.componentInstance.selectedPayments.subscribe((item: any) => {
        modalRef.close();
      });
    }
    else if (type === 'incoming_payments') {
      modalOptions = {
        keyboard: false,
        size: 'xl'
      };
      const modalRef = this.mService.open(AddIncomingComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.modelType = 'Model';
      modalRef.componentInstance.title = 'Add Incoming Payments';
      modalRef.componentInstance.itemId = 0;
      modalRef.componentInstance.selectedPayments.subscribe((item: any) => {
        modalRef.close();
      });
    }
    else if (type === 'outgoing_payments') {
      modalOptions = {
        keyboard: false,
        size: 'xl'
      };
      const modalRef = this.mService.open(AddOutgoingComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.modelType = 'Model';
      modalRef.componentInstance.title = 'Add Outgoing Payments';
      modalRef.componentInstance.itemId = 0;
      modalRef.componentInstance.selectedPayments.subscribe((item: any) => {
        modalRef.close();
      });
    }
  }

  loadRealTransactionsForBP(bpType: string, bpId: any): void {
    if (!bpType || !bpId) return;
    this.apiService.get(`internal-reconciliation/transactions/${bpType}/${bpId}`).subscribe(
      (res: any) => {
        if (res && res.data) {
          this.model.items = res.data.map((item: any) => {
            return {
              ...item,
              amount_to_reconcile: '' // Empty initially
            };
          });
          this.calculateTotals();
          this.autoAllocateSelected();
          this.cdr.detectChanges();
        }
      },
      (err: any) => {
        console.error('Error fetching transactions:', err);
        const entityLabel = bpType === 'Account' ? 'selected Account' : 'selected BP';

        this.toastr.error(`Failed to load outstanding transactions for the ${entityLabel}.`);
      }
    );
  }
  getTotalDebit(): number {
    if (!this.model.items) return 0;
    return this.model.items
      .filter((item: any) => item.selected && this.isDebitSide(item))
      .reduce((sum: number, item: any) => sum + Math.abs(parseFloat(item.amount_to_reconcile || 0)), 0);
  }

  // Actual reconciled amount on the CREDIT side (OB/payments etc.)
  getTotalCredit(): number {
    if (!this.model.items) return 0;
    return this.model.items
      .filter((item: any) => item.selected && !this.isDebitSide(item))
      .reduce((sum: number, item: any) => sum + Math.abs(parseFloat(item.amount_to_reconcile || 0)), 0);
  }



  // getTotalAmountToReconcile(): number {
  //   if (!this.model.items) return 0;

  //   const selectedItems = this.model.items.filter((item: any) => item.selected);

  //   let totalDebit = 0;
  //   let totalCredit = 0;

  //   selectedItems.forEach((item: any) => {
  //     const amt = parseFloat(item.amount_to_reconcile || 0);
  //     const debit = parseFloat(item.debit || 0);
  //     const credit = parseFloat(item.credit || 0);

  //     if (debit > 0) {
  //       totalDebit += Math.abs(amt);
  //     } else if (credit !== 0) {
  //       totalCredit += Math.abs(amt);
  //     } else {
  //       const balance = parseFloat(item.balance_due || 0);
  //       if (balance > 0) {
  //         totalDebit += Math.abs(amt);
  //       } else if (balance < 0) {
  //         totalCredit += Math.abs(amt);
  //       }
  //     }
  //   });

  //   // Return Credit - Debit (matches model.total_reconciled)
  //   return totalCredit - totalDebit;
  // }


  getTotalAmountToReconcile(): number {
    return parseFloat((this.getTotalCredit() - this.getTotalDebit()).toFixed(3));
  }

  onAmountClick(index: number): void {
    if (this.viewOnly) return;

    const item = this.model.items[index];
    // Only populate if the row is selected and amount is empty or zero
    if (item.selected && (!item.amount_to_reconcile || parseFloat(item.amount_to_reconcile) === 0)) {
      const balance = parseFloat(item.balance_due || 0);
      item.amount_to_reconcile = balance.toFixed(3);
      this.calculateTotals();
    }
  }




  calculateTotals(): void {
    if (this.model.items) {
      let totalOutstanding = 0;
      let totalDebit = 0;
      let totalCredit = 0;

      this.model.items.forEach((item: any) => {
        const balance = parseFloat(item.balance_due || 0);
        totalOutstanding += balance;

        if (item.selected) {
          const amt = parseFloat(item.amount_to_reconcile || 0);
          const debit = parseFloat(item.debit || 0);
          const credit = parseFloat(item.credit || 0);

          if (debit > 0) {
            totalDebit += Math.abs(amt);
          } else if (credit !== 0) {
            totalCredit += Math.abs(amt);
          } else {
            if (balance > 0) {
              totalDebit += Math.abs(amt);
            } else if (balance < 0) {
              totalCredit += Math.abs(amt);
            }
          }
        }
      });

      this.model.total_reconciled = parseFloat((totalCredit - totalDebit).toFixed(3));
      this.model.total_balance_due = totalOutstanding;
      // ⛔ removed the alert that used to live here — it was firing on every render
    }

    this.cdr.detectChanges();
  }

  onInputChange(event: any, index: number, field: string): void {
    if (this.viewOnly) return;

    let item = this.model.items[index];

    if (field === 'selected') {
      let isChecked = event.target.checked;

      // Store the current state
      const oldSelected = item.selected;
      const oldAmount = item.amount_to_reconcile;

      // If trying to unselect, always allow it
      if (!isChecked) {
        item.selected = false;
        item.amount_to_reconcile = '';
        this.calculateTotals();
        return;
      }

      // Trying to select - check if it will make total negative
      // Temporarily apply the change
      item.selected = true;
      const balance = parseFloat(item.balance_due || 0);
      item.amount_to_reconcile = balance.toFixed(3);

      // Calculate what the new total would be
      const newTotal = this.calculateNewTotal();

      // If new total would be negative, revert and show alert
      if (newTotal < 0) {
        // Revert
        item.selected = oldSelected;
        item.amount_to_reconcile = oldAmount;

        this.alertService.showAlert(
          'Warning',
          'Cannot select this item. Total would become negative (Current: ' + this.model.total_reconciled.toFixed(3) + ').',
          'warning'
        );

        this.cdr.detectChanges();
        return;
      }

      // If valid, keep the change and recalculate
      this.calculateTotals();
    }
    else if (field === 'amount_to_reconcile') {
      let val = parseFloat(event.target.value) || 0;

      const balance = parseFloat(item.balance_due || 0);

      if (balance < 0 && val > 0) {
        this.toastr.warning('Credit amounts should be negative', 'Sign Correction');
        val = -val;
      } else if (balance > 0 && val < 0) {
        this.toastr.warning('Debit amounts should be positive', 'Sign Correction');
        val = Math.abs(val);
      }

      // Store current state
      const oldAmount = item.amount_to_reconcile;
      const oldSelected = item.selected;

      // Temporarily apply change
      item.amount_to_reconcile = val !== 0 ? val.toFixed(3) : '';
      const newSelected = val !== 0;
      item.selected = newSelected;

      // If trying to unselect by setting amount to 0, always allow
      if (!newSelected) {
        this.calculateTotals();
        return;
      }

      // Calculate new total
      const newTotal = this.calculateNewTotal();

      // If new total would be negative, revert
      if (newTotal < 0) {
        item.amount_to_reconcile = oldAmount;
        item.selected = oldSelected;

        this.alertService.showAlert(
          'Warning',
          'Cannot set this amount. Total would become negative (Current: ' + this.model.total_reconciled.toFixed(3) + ').',
          'warning'
        );

        this.cdr.detectChanges();
        return;
      }

      // If valid, keep the change
      this.calculateTotals();
    }
  }

  // Helper method to calculate new total without updating the model
  calculateNewTotal(): number {
    if (!this.model.items) return 0;

    let totalDebit = 0;
    let totalCredit = 0;

    this.model.items.forEach((item: any) => {
      if (item.selected) {
        const amt = parseFloat(item.amount_to_reconcile || 0);
        const debit = parseFloat(item.debit || 0);
        const credit = parseFloat(item.credit || 0);

        if (debit > 0) {
          totalDebit += Math.abs(amt);
        } else if (credit !== 0) {
          totalCredit += Math.abs(amt);
        } else {
          const balance = parseFloat(item.balance_due || 0);
          if (balance > 0) {
            totalDebit += Math.abs(amt);
          } else if (balance < 0) {
            totalCredit += Math.abs(amt);
          }
        }
      }
    });

    return parseFloat((totalCredit - totalDebit).toFixed(3));
  }



  getSelectedCount(): number {
    return (this.model.items || []).filter((item: any) => item.selected).length;
  }


  saveFormsubmit(f: NgForm): void {
    if (this.viewOnly) {
      this.back();
      return;
    }

    if (!this.model.bp_id) {
      const entityName = this.model.bp_type === 'Account' ? 'an Account' : 'a BP Name';
      this.alertService.showAlert('Validation', `Please select ${entityName} first.`, 'warning');
      return;
    }

    if (this.model.total_reconciled < 0) {
      this.alertService.showAlert('Validation', 'OMR amount cannot be negative.', 'warning');
      return;
    }

    const selectedItems = this.model.items.filter((i: any) => i.selected && i.amount_to_reconcile !== 0);
    if (selectedItems.length === 0) {
      this.alertService.showAlert('Validation', 'Please select at least one transaction row with a non-zero Amount to Reconcile.', 'warning');
      return;
    }

    const hasZeroAmountRow = selectedItems.some(
      (i: any) => Math.abs(parseFloat(i.amount_to_reconcile || 0)) === 0
    );
    if (hasZeroAmountRow) {
      this.alertService.showAlert('Validation', 'Every selected row must have a non-zero Amount to Reconcile.', 'warning');
      return;
    }

    // Validate that the absolute sum of selected credits is less than or equal to the selected OB amount
    let totalOBDebitSelected = 0;
    let totalSelectedCredit = 0;
    if (this.model.items) {
      this.model.items.forEach((item: any) => {
        const isOB = item.origin === 'OB' || item.document_type === 'OB';
        if (isOB) {
          if (item.selected) {
            totalOBDebitSelected += parseFloat(item.amount_to_reconcile || 0);
          }
        } else if (item.selected) {
          totalSelectedCredit += parseFloat(item.amount_to_reconcile || 0);
        }
      });
    }

    const absOB = Math.abs(totalOBDebitSelected);
    const absOther = Math.abs(totalSelectedCredit);

    if (absOB > 0 && absOther > absOB) {
      this.alertService.showAlert('Validation', 'Selected amount is more than OB amount.', 'warning');
      return;
    }

    this.model.items = this.model.items.map((item: any) => ({
      ...item,
      total_reconciled: this.model.total_reconciled
    }));

    this.loading = true;
    this.model.status = 'Reconciled';
    this.apiService.post('internal-reconciliation/add', this.model).subscribe(
      (res: any) => {
        this.toastr.success('Internal Reconciliation saved successfully!', 'Success');
        this.loading = false;
        this.back();
      },
      (err: any) => {
        console.error('Error saving reconciliation:', err);
        this.toastr.error(err.error?.message || 'Failed to save internal reconciliation.', 'Error');
        this.loading = false;
      }
    );
  }
  // Sum of selected items' contribution, excluding one index — used to know how much "room" is left
  getOtherItemsTotal(excludeIndex: number): number {
    if (!this.model.items) return 0;
    let totalDebit = 0;
    let totalCredit = 0;

    this.model.items.forEach((item: any, idx: number) => {
      if (idx === excludeIndex || !item.selected) return;
      const amt = parseFloat(item.amount_to_reconcile || 0);
      const debit = parseFloat(item.debit || 0);
      const credit = parseFloat(item.credit || 0);
      const balance = parseFloat(item.balance_due || 0);

      if (debit > 0) totalDebit += Math.abs(amt);
      else if (credit !== 0) totalCredit += Math.abs(amt);
      else if (balance > 0) totalDebit += Math.abs(amt);
      else if (balance < 0) totalCredit += Math.abs(amt);
    });

    return parseFloat((totalCredit - totalDebit).toFixed(3));
  }

  isDebitSide(item: any): boolean {
    const debit = parseFloat(item.debit || 0);
    const credit = parseFloat(item.credit || 0);
    const balance = parseFloat(item.balance_due || 0);
    return debit > 0 || (credit === 0 && balance > 0);
  }

  // True if any OTHER selected row is on the credit side (i.e. there is credit to cap against)
  hasOtherCreditSelected(excludeIndex: number): boolean {
    return (this.model.items || []).some(
      (item: any, idx: number) => idx !== excludeIndex && item.selected && !this.isDebitSide(item)
    );
  }

  // Checkbox toggled — ONLY thing that changes `selected`
  // onSelectChange(event: any, index: number): void {
  //   if (this.viewOnly) return;
  //   const item = this.model.items[index];
  //   item.selected = event.target.checked;

  //   if (!item.selected) {
  //     item.amount_to_reconcile = '';
  //     this.calculateTotals();
  //     return;
  //   }

  //   // auto-fill remaining balance, capped to whatever room is left
  //   const balance = parseFloat(item.balance_due || 0);
  //   let amt = Math.abs(balance);

  //   if (this.isDebitSide(item)) {
  //     const room = this.getOtherItemsTotal(index);
  //     if (amt > room) {
  //       amt = Math.max(room, 0);
  //       this.toastr.info(
  //         amt > 0 ? `Amount capped to available balance (${amt.toFixed(3)})` : 'No remaining balance to allocate here.',
  //         'Adjusted'
  //       );
  //     }
  //   }

  //   item.amount_to_reconcile = amt > 0 ? amt.toFixed(3) : '';
  //   this.calculateTotals();
  // }

  onSelectChange(event: any, index: number): void {
    if (this.viewOnly) return;
    const item = this.model.items[index];
    const isChecking = event.target.checked;

    if (!isChecking) {
      item.selected = false;
      item.amount_to_reconcile = '';
      this.calculateTotals();
      return;
    }

    const balance = parseFloat(item.balance_due || 0);
    const isDebit = this.isDebitSide(item);

    // Debit side → positive, Credit side → negative (keep balance's own sign)
    let amt = isDebit ? Math.abs(balance) : -Math.abs(balance);

    if (isDebit && this.hasOtherCreditSelected(index)) {
      const room = this.getOtherItemsTotal(index);

      if (Math.abs(amt) > room) {
        const capped = Math.max(room, 0);

        if (capped <= 0) {
          item.selected = false;
          event.target.checked = false;
          this.alertService.showAlert(
            'Warning',
            'No remaining balance available to allocate to this row.',
            'warning'
          );
          this.cdr.detectChanges();
          return;
        }

        amt = capped; // debit side, positive
        this.alertService.showAlert(
          'Info',
          `Amount capped to available balance (${amt.toFixed(3)}).`,
          'info'
        );
      }
    }

    item.selected = true;
    item.amount_to_reconcile = amt !== 0 ? amt.toFixed(3) : '';
    this.calculateTotals();
  }


  // Allocates amounts for rows that arrive already selected (bulk / handoff).
  // Credit side takes its full balance (negative); debit side is filled in order
  // until the available credit is used up. Nothing else calls this.
  autoAllocateSelected(): void {
    if (!this.model.items) return;
    const selected = this.model.items.filter((i: any) => i.selected);
    if (selected.length === 0) return;

    let room = 0;

    selected.forEach((item: any) => {
      if (!this.isDebitSide(item)) {
        const amt = -Math.abs(parseFloat(item.balance_due || 0));
        item.amount_to_reconcile = amt !== 0 ? amt.toFixed(3) : '';
        room += Math.abs(amt);
      }
    });

    selected.forEach((item: any) => {
      if (this.isDebitSide(item)) {
        const bal = Math.abs(parseFloat(item.balance_due || 0));
        const amt = Math.min(bal, Math.max(room, 0));
        room = parseFloat((room - amt).toFixed(3));
        if (amt > 0) {
          item.amount_to_reconcile = amt.toFixed(3);
        } else {
          item.selected = false;
          item.amount_to_reconcile = '';
        }
      }
    });

    this.calculateTotals();
  }

  // Live typing — only caps if you overshoot the room, never deselects, never reformats normally
  // onAmountInput(index: number): void {
  //   if (this.viewOnly) return;
  //   const item = this.model.items[index];
  //   if (!item.selected) return;

  //   let val = parseFloat(item.amount_to_reconcile) || 0;

  //   if (this.isDebitSide(item)) {
  //     const room = this.getOtherItemsTotal(index);
  //     if (val > room) {
  //       const capped = Math.max(room, 0);
  //       item.amount_to_reconcile = capped > 0 ? capped.toFixed(3) : '';
  //       this.toastr.info(`Amount capped to available balance (${capped.toFixed(3)})`, 'Adjusted');
  //     }
  //   }

  //   this.calculateTotals();
  // }

  onAmountInput(index: number): void {
    if (this.viewOnly) return;
    const item = this.model.items[index];
    if (!item.selected) return;

    let val = parseFloat(item.amount_to_reconcile) || 0;

    if (this.isDebitSide(item) && this.hasOtherCreditSelected(index)) {
      const room = this.getOtherItemsTotal(index);

      if (val > room) {
        const capped = Math.max(room, 0);

        if (capped <= 0) {
          // No room— deselect this row and clear it, since manual typing pushed it past the limit
          item.selected = false;
          item.amount_to_reconcile = '';
          this.alertService.showAlert(
            'Warning',
            'No remaining balance available. This row has been deselected.',
            'warning'
          );
          this.calculateTotals();
          this.cdr.detectChanges();
          return;
        }

        item.amount_to_reconcile = capped.toFixed(3);
        this.alertService.showAlert(
          'Info',
          `Amount capped to available balance (${capped.toFixed(3)}).`,
          'info'
        );
      }
    }

    this.calculateTotals();
  }

  // Blur — just sign correction + formatting, no capping, no deselect
  onAmountBlur(index: number): void {
    if (this.viewOnly) return;
    const item = this.model.items[index];
    if (!item.selected) return;

    let val = parseFloat(item.amount_to_reconcile) || 0;
    const balance = parseFloat(item.balance_due || 0);

    if (balance < 0 && val > 0) {
      this.toastr.warning('Credit amounts should be negative', 'Sign Correction');
      val = -val;
    } else if (balance > 0 && val < 0) {
      this.toastr.warning('Debit amounts should be positive', 'Sign Correction');
      val = Math.abs(val);
    }

    item.amount_to_reconcile = val !== 0 ? val.toFixed(3) : '';
    this.calculateTotals();
  }


  back(): void {
    this.tabService.back('finance/internal-reconciliation', this.tabId);
  }
}
