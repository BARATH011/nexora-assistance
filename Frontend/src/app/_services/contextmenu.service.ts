import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { ModalService } from './modal.service';

@Injectable({
  providedIn: 'root'
})
export class ContextmenuService {

  constructor(private modalService: ModalService,) { }

  getContextMenuOptions(pageName: string): Array<{ label: string; action: string }> {
    // alert(5)
    switch (pageName) {
      case 'sales_enquiry':
        return [
          { label: 'Route Map', action: 'openRelationshipMap' },
          { label: 'Cancel', action: 'cancel' },
          { label: 'Close', action: 'close' }
        ];
      case 'view':
        return [
          { label: 'Route Map', action: 'openRelationshipMap' },
          // { label: 'Cancel', action: 'cancel' },
          // { label: 'Close', action: 'close' }
        ];
      case 'sales_quotation':
        return [
          { label: 'Route Map', action: 'openRelationshipMap' },
          { label: 'View Generate PDF', action: 'viewReport' },
          { label: 'Cancel', action: 'cancel' },
          { label: 'Close', action: 'close' }
        ];

      case 'sales_order':
        return [
          { label: 'Route Map', action: 'openRelationshipMap' },
          { label: 'View Generate PDF', action: 'viewReport' },
          { label: 'Cancel', action: 'cancel' },
          { label: 'Close', action: 'close' }
        ];

      case 'sales_invoice':
        return [
          { label: 'Route Map', action: 'openRelationshipMap' },
          { label: 'Cancel', action: 'cancel' },
          { label: 'Close', action: 'close' }
        ];
      case 'sales_delivery':
        return [
          { label: 'Route Map', action: 'openRelationshipMap' },
          { label: 'View Generate PDF', action: 'viewReport' },
          { label: 'Cancel', action: 'cancel' },
          { label: 'Close', action: 'close' }
        ];
      case 'sales_creditmemo':
        return [
          { label: 'Route Map', action: 'openRelationshipMap' },
          { label: 'Cancel', action: 'cancel' },
          { label: 'Close', action: 'close' }
        ];
      case 'sales_advance':
        return [
        //  { label: 'Route Map', action: 'openRelationshipMap' },
          { label: 'Cancel', action: 'cancel' },
          { label: 'Close', action: 'close' }
        ];
      case 'sales_return':
        return [
          { label: 'Route Map', action: 'openRelationshipMap' },
          { label: 'Cancel', action: 'cancel' },
          { label: 'Close', action: 'close' }
        ];
      case 'purchase_order':
        return [
          { label: 'Route Map', action: 'openRelationshipMap' },
          { label: 'View Generate PDF', action: 'viewReport' },
          { label: 'Cancel', action: 'cancel' },
          { label: 'Close', action: 'close' }
        ];
      case 'purchase_indent':
        return [
          { label: 'Route Map', action: 'openRelationshipMap' },
          // { label: 'View Generate PDF', action: 'viewReport' },
          { label: 'Cancel', action: 'cancel' },
          { label: 'Close', action: 'close' }
        ];
      case 'purchase_enquiry':
        return [
          { label: 'Route Map', action: 'openRelationshipMap' },
          // { label: 'View Generate PDF', action: 'viewReport' },
          { label: 'Cancel', action: 'cancel' },
          { label: 'Close', action: 'close' }
        ];
      case 'purchase_quotation':
        return [
          { label: 'Route Map', action: 'openRelationshipMap' },
          // { label: 'View Generate PDF', action: 'viewReport' },
          { label: 'Cancel', action: 'cancel' },
          { label: 'Close', action: 'close' }
        ];
      //purchase_comparequotation
      case 'purchase_comparequotation':
        return [
          { label: 'Route Map', action: 'openRelationshipMap' },
          // { label: 'View Generate PDF', action: 'viewReport' },
          { label: 'Cancel', action: 'cancel' },
          { label: 'Close', action: 'close' }
        ];
      //purchase_invoice
      case 'purchase_invoice':
        return [
          { label: 'Route Map', action: 'openRelationshipMap' },
          // { label: 'View Generate PDF', action: 'viewReport' },
          { label: 'Cancel', action: 'cancel' },
          { label: 'Close', action: 'close' }
        ];
      //sales_invoice
      // case 'sales_invoice':
      //   return [
      //     { label: 'Route Map', action: 'openRelationshipMap' },
      //     // { label: 'View Generate PDF', action: 'viewReport' },
      //     { label: 'Cancel', action: 'cancel' },
      //     { label: 'Close', action: 'close' }
      //   ];
      //purchase_creditmemo
      case 'purchase_creditmemo':
        return [
          { label: 'Route Map', action: 'openRelationshipMap' },
          // { label: 'View Generate PDF', action: 'viewReport' },
          { label: 'Cancel', action: 'cancel' },
          { label: 'Close', action: 'close' }
        ];
      //incoming_payment
      case 'incoming_payment':
        return [

          { label: 'Cancel', action: 'cancel' },
          //{ label: 'Close', action: 'close' }
        ];
      case 'outgoing_payment':
        return [

          { label: 'Cancel', action: 'cancel' },
          //{ label: 'Close', action: 'close' }
        ];
      case 'page2':
        return [
          { label: 'View Details', action: 'viewDetails' },
          { label: 'Edit', action: 'edit' }
        ];
      // Add more cases for different pages as needed
      default:
        return [];
    }
  }


getContextMenuOptions1(pageName: string, modelData: any): Array<{ label: string; action: string }> {
  const baseOptions: Array<{ label: string; action: string }> = [];

  const status = modelData?.status;

  // ✅ allow Open / null / '' / undefined
  const isOpenOrNull =
    status === 'Open' || status === null || status === '' || status === undefined;

  /* --------------------------------------------------
     SPECIAL CASE: ADVANCE / RETURN PAGES
  -------------------------------------------------- */
  if (
    pageName === 'sales_advance' ||
    pageName === 'purchase_advance' ||
    pageName === 'purchase_return' ||
    pageName === 'sales_return' ||
    pageName === 'sales_invoice'
    
  ) {
    if (modelData?.id && isOpenOrNull) {
      return [
        { label: 'Route Map', action: 'openRelationshipMap' },
        { label: 'Cancel', action: 'cancel' },
        { label: 'Close', action: 'close' }
      ];
    }
    return [];
  }

  /* --------------------------------------------------
     ROUTE MAP (EXCEPT SOME PAGES)
  -------------------------------------------------- */
  if (
    pageName !== 'incoming_payment' &&
    pageName !== 'outgoing_payment' &&
    pageName !== 'purchase_comparequotation'
  ) {
    baseOptions.push({ label: 'Route Map', action: 'openRelationshipMap' });
  }

  /* --------------------------------------------------
     PDF PAGES
  -------------------------------------------------- */
  const pdfPages = ['sales_quotation', 'sales_order', 'sales_delivery'];
  if (pdfPages.includes(pageName)) {
    baseOptions.push({ label: 'View Generate PDF', action: 'viewReport' });
  }

  /* --------------------------------------------------
     CANCEL / CLOSE (OPEN OR NULL)
  -------------------------------------------------- */
  const shouldShowCancelClose = modelData?.id && isOpenOrNull;

  if (shouldShowCancelClose) {
    baseOptions.push(
      { label: 'Cancel', action: 'cancel' },
      { label: 'Close', action: 'close' }
    );
  }

  /* --------------------------------------------------
     PAGE SPECIFIC OVERRIDES
  -------------------------------------------------- */
  switch (pageName) {
    case 'view':
      return [{ label: 'Route Map', action: 'openRelationshipMap' }];

    case 'incoming_payment':
    case 'outgoing_payment':
      return shouldShowCancelClose
        ? [{ label: 'Cancel', action: 'cancel' },
      { label: 'Close', action: 'close' }]
        : [];

    case 'material_transfer':
      return shouldShowCancelClose
        ? [{ label: 'Cancel', action: 'cancel' },
      { label: 'Close', action: 'close' }]
        : [];

    default:
      return baseOptions;
  }
}


  openRelationshipMap(item: any): Observable<any> {
    console.log('Open Relationship Map for:', item);

    return of({ success: true });
  }

  delete(item: any): Observable<any> {
    console.log('Delete item:', item);
    return of({ success: true });
  }

  viewDetails(item: any): Observable<any> {
    console.log('View Details for:', item);
    return of({ success: true });
  }

  edit(item: any): Observable<any> {
    console.log('Edit item:', item);
    return of({ success: true });
  }
}
