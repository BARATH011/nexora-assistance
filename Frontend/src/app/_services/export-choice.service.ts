import { Injectable } from '@angular/core';
import * as ExcelJS from 'exceljs';
import { DateFormatPipe } from 'src/app/_pipe/date-format.pipe';
import { IconButtonService } from './icon-button.service';
import { ApiService } from './api.service';

export interface ExportHeader {
  key: string;
  display: string;
  format?: string;
  excludeFromExport?: boolean;
  condition?: (item: any) => any;
}

@Injectable({
  providedIn: 'root',
})
export class ExportChoiceService {

  private currencyMap: { [id: number]: { name: string; code: string } } = {
    1: { name: 'US Dollar', code: 'USD' },
    2: { name: 'Euro', code: 'EUR' },
    3: { name: 'British Pound', code: 'GBP' },
    9: { name: 'INR', code: 'INR' },
  };
  private uomMap: { [id: number]: string } = {};
  private dropdownsLoaded = false;

  constructor(
    private iconButtonService: IconButtonService,
    private apiService: ApiService
  ) {}

  /**
   * Show a branded Excel / PDF choice popup for a row-level Download action.
   */
  showChoice(
    item: any,
    pageUrl: string,
    headers: ExportHeader[],
    title: string
  ): void {
    this.removePopup();
    this.injectStyles();

    const docNo = this.getDocumentNo(item);

    const overlay = document.createElement('div');
    overlay.id = 'export-choice-overlay';

    const popup = document.createElement('div');
    popup.id = 'export-choice-popup';
    popup.innerHTML = `
      <div class="ec-header">
        <div class="ec-header-top">
          <div class="ec-header-title">
            <i class="fas fa-file-download"></i>
            <span>Download Options</span>
          </div>
          <button class="ec-close-btn" id="ec-close-btn" title="Close">&times;</button>
        </div>
        <div class="ec-doc-info">
          <div class="ec-doc-name">${this.escapeHtml(title)}</div>
          ${docNo ? `<div class="ec-doc-badge"><i class="fas fa-hashtag" style="margin-right:5px;opacity:0.85;"></i>${this.escapeHtml(docNo)}</div>` : ''}
        </div>
      </div>
      <div class="ec-body">
        <div class="ec-subtitle">Select File Format</div>
        <button class="ec-btn ec-btn-excel" id="ec-excel-btn">
          <div class="ec-icon-wrapper ec-excel-icon-bg">
            <i class="fas fa-file-excel"></i>
          </div>
          <div class="ec-btn-text">
            <span class="ec-btn-title">Export to Excel</span>
            <span class="ec-btn-sub">Microsoft Excel (.xlsx)</span>
          </div>
          <i class="fas fa-chevron-right ec-arrow"></i>
        </button>
        <button class="ec-btn ec-btn-pdf" id="ec-pdf-btn">
          <div class="ec-icon-wrapper ec-pdf-icon-bg">
            <i class="fas fa-file-pdf"></i>
          </div>
          <div class="ec-btn-text">
            <span class="ec-btn-title">Export to PDF</span>
            <span class="ec-btn-sub">Adobe PDF Document (.pdf)</span>
          </div>
          <i class="fas fa-chevron-right ec-arrow"></i>
        </button>
      </div>
    `;

    document.body.appendChild(overlay);
    document.body.appendChild(popup);

    const close = () => this.removePopup();
    overlay.addEventListener('click', close);
    (popup.querySelector('#ec-close-btn') as HTMLButtonElement)?.addEventListener('click', close);

    (popup.querySelector('#ec-excel-btn') as HTMLButtonElement)?.addEventListener('click', () => {
      close();
      this.exportRowToExcel(item, headers, title, pageUrl);
    });

    (popup.querySelector('#ec-pdf-btn') as HTMLButtonElement)?.addEventListener('click', () => {
      close();
      this.iconButtonService.downloadPdf(item, pageUrl);
    });
  }

  private getDocumentNo(item: any): string {
    if (!item) return '';
    const keys = [
      'enquiry_no', 'quotation_no', 'quote_no', 'order_no', 'so_no', 'po_no',
      'delivery_no', 'do_no', 'invoice_no', 'inv_no', 'receipt_no', 'return_no',
      'returnrequest_no', 'indent_no', 'advance_no', 'credit_no', 'comparequote_no',
      'landedcost_no', 'jts_no', 'jobcost_no', 'doc_no', 'document_no', 'no', 'code', 'id'
    ];
    for (const k of keys) {
      if (item[k] !== undefined && item[k] !== null && item[k] !== '') {
        return String(item[k]);
      }
    }
    return '';
  }

  private removePopup(): void {
    document.getElementById('export-choice-overlay')?.remove();
    document.getElementById('export-choice-popup')?.remove();
  }

  private injectStyles(): void {
    document.getElementById('export-choice-style')?.remove();
    const style = document.createElement('style');
    style.id = 'export-choice-style';
    style.textContent = `
      #export-choice-overlay {
        position: fixed; inset: 0; z-index: 99998;
        background: rgba(15, 23, 42, 0.45);
        backdrop-filter: blur(5px);
        -webkit-backdrop-filter: blur(5px);
      }
      #export-choice-popup {
        position: fixed; top: 50%; left: 50%;
        transform: translate(-50%, -50%);
        z-index: 99999;
        background: #ffffff;
        border-radius: 20px;
        box-shadow: 0 25px 65px -10px rgba(15, 23, 42, 0.35), 0 10px 30px -5px rgba(15, 23, 42, 0.12);
        width: 340px;
        max-width: 90vw;
        overflow: hidden;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        animation: ecPopIn .22s cubic-bezier(.34,1.56,.64,1);
        border: 1px solid rgba(255, 255, 255, 0.8);
      }
      @keyframes ecPopIn {
        from { opacity: 0; transform: translate(-50%, -42%) scale(0.92); }
        to   { opacity: 1; transform: translate(-50%, -50%) scale(1); }
      }

      #export-choice-popup .ec-header {
        background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%);
        color: #ffffff;
        padding: 20px 22px 18px;
        display: flex; flex-direction: column; gap: 12px;
        position: relative;
      }

      #export-choice-popup .ec-header-top {
        display: flex; align-items: center; justify-content: space-between;
      }

      #export-choice-popup .ec-header-title {
        display: flex; align-items: center; gap: 8px;
        font-size: 13px; font-weight: 600; text-transform: uppercase;
        letter-spacing: 0.8px; color: rgba(255, 255, 255, 0.85);
      }

      #export-choice-popup .ec-close-btn {
        background: rgba(255, 255, 255, 0.18);
        border: none; border-radius: 50%;
        width: 28px; height: 28px;
        color: #ffffff; font-size: 16px; line-height: 1;
        display: flex; align-items: center; justify-content: center;
        cursor: pointer; transition: all .18s;
      }
      #export-choice-popup .ec-close-btn:hover {
        background: rgba(255, 255, 255, 0.3); transform: rotate(90deg);
      }

      #export-choice-popup .ec-doc-info {
        display: flex; flex-direction: column; gap: 6px;
      }

      #export-choice-popup .ec-doc-name {
        font-size: 18px; font-weight: 700; color: #ffffff;
        line-height: 1.25; letter-spacing: -0.2px;
      }

      #export-choice-popup .ec-doc-badge {
        align-self: flex-start;
        display: inline-flex; align-items: center;
        background: rgba(255, 255, 255, 0.2);
        backdrop-filter: blur(4px);
        border: 1px solid rgba(255, 255, 255, 0.35);
        border-radius: 20px;
        padding: 3px 11px;
        font-size: 12px; font-weight: 600; color: #ffffff;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
      }

      #export-choice-popup .ec-body {
        padding: 20px 22px 22px;
        display: flex; flex-direction: column; gap: 12px;
        background: #ffffff;
      }

      #export-choice-popup .ec-subtitle {
        font-size: 11px; font-weight: 700; text-transform: uppercase;
        letter-spacing: 0.8px; color: #94a3b8; margin-bottom: 2px;
      }

      #export-choice-popup .ec-btn {
        display: flex; align-items: center; gap: 14px;
        width: 100%; padding: 12px 14px;
        border: 1px solid #e2e8f0; border-radius: 14px;
        cursor: pointer; text-align: left;
        transition: all .2s cubic-bezier(.4,0,.2,1);
        background: #ffffff;
      }

      #export-choice-popup .ec-btn:hover {
        transform: translateY(-2px);
      }
      #export-choice-popup .ec-btn:active {
        transform: translateY(0);
      }

      #export-choice-popup .ec-btn-excel {
        background: linear-gradient(135deg, #f0fdf4 0%, #ffffff 100%);
        border-color: #bbf7d0;
      }
      #export-choice-popup .ec-btn-excel:hover {
        border-color: #4ade80;
        box-shadow: 0 8px 20px -4px rgba(22, 163, 74, 0.2);
      }

      #export-choice-popup .ec-btn-pdf {
        background: linear-gradient(135deg, #fef2f2 0%, #ffffff 100%);
        border-color: #fecaca;
      }
      #export-choice-popup .ec-btn-pdf:hover {
        border-color: #f87171;
        box-shadow: 0 8px 20px -4px rgba(220, 38, 38, 0.2);
      }

      #export-choice-popup .ec-btn-cancel {
        background: #f8fafc; border-color: #e2e8f0;
        justify-content: center; gap: 8px;
        padding: 11px 16px; margin-top: 4px;
        color: #64748b; font-size: 13px; font-weight: 600;
      }
      #export-choice-popup .ec-btn-cancel:hover {
        background: #f1f5f9; color: #334155; border-color: #cbd5e1;
      }

      #export-choice-popup .ec-icon-wrapper {
        width: 40px; height: 40px; border-radius: 10px;
        display: flex; align-items: center; justify-content: center;
        font-size: 20px; flex-shrink: 0;
      }

      #export-choice-popup .ec-excel-icon-bg {
        background: #dcfce7; color: #15803d;
      }
      #export-choice-popup .ec-pdf-icon-bg {
        background: #fee2e2; color: #b91c1c;
      }

      #export-choice-popup .ec-btn-text {
        display: flex; flex-direction: column; gap: 2px; flex-grow: 1;
      }

      #export-choice-popup .ec-btn-title {
        font-size: 14px; font-weight: 600; color: #0f172a;
      }
      #export-choice-popup .ec-btn-excel .ec-btn-title { color: #14532d; }
      #export-choice-popup .ec-btn-pdf .ec-btn-title { color: #7f1d1d; }

      #export-choice-popup .ec-btn-sub {
        font-size: 11px; font-weight: 500; color: #64748b;
      }

      #export-choice-popup .ec-arrow {
        font-size: 12px; color: #cbd5e1; transition: transform .2s, color .2s;
      }
      #export-choice-popup .ec-btn:hover .ec-arrow {
        transform: translateX(3px); color: #64748b;
      }
    `;
    document.head.appendChild(style);
  }

  async exportRowToExcel(
    item: any,
    headers: ExportHeader[],
    title: string,
    pageUrl?: string
  ): Promise<void> {
    let docData = item;

    // Fetch full document data if line items are missing
    if (pageUrl && item?.id && (!item.items || !Array.isArray(item.items) || item.items.length === 0)) {
      const endpoint = this.getEndpointForPageUrl(pageUrl, item.id);
      if (endpoint) {
        try {
          const res = await this.apiService.get(endpoint).toPromise();
          if (res && (res.data || res)) {
            docData = res.data ? res.data : res;
          }
        } catch (e) {
          console.warn('Could not fetch full document details, using list row item:', e);
        }
      }
    }

    if (pageUrl === 'stock_opening' || pageUrl === 'stock-opening') {
      await this.exportStockOpeningToExcel(docData, title);
      return;
    }

    const datePipe = new DateFormatPipe();
    const items = docData.items || docData.line_items || docData.details || docData.items_list || [];
    const isPO = pageUrl === 'purchase_orders';
    // if (isPO) console.log('PO export first item:', JSON.stringify(items[0]));

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'EFS System';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet(title, {
      pageSetup: { fitToPage: true, orientation: 'landscape' },
    });

    const BRAND_BLUE  = '1E40AF';
    const LIGHT_BLUE  = 'EFF6FF';
    const TOTAL_BG    = 'DBEAFE';
    const HEADER_FG   = 'FFFFFF';
    const BORDER_CLR = 'BFDBFE';

    const thinBorder: Partial<ExcelJS.Borders> = {
      top:    { style: 'thin', color: { argb: BORDER_CLR } },
      left:   { style: 'thin', color: { argb: BORDER_CLR } },
      bottom: { style: 'thin', color: { argb: BORDER_CLR } },
      right:  { style: 'thin', color: { argb: BORDER_CLR } },
    };

    if (Array.isArray(items) && items.length > 0) {
      const isPurchaseReceipt = pageUrl === 'purchase_receipt';
      const isPurchaseInvoice = pageUrl === 'purchase_invoice' || pageUrl === 'ap_invoice';
      const isPurchaseDoc = isPurchaseReceipt || isPO || isPurchaseInvoice;

      if (isPurchaseDoc) {
        await this.loadDropdownsIfNeeded();

        let currName = '';
        let currCode = '';
        if (docData.currency && typeof docData.currency === 'object') {
          currName = docData.currency.name || '';
          currCode = docData.currency.code || '';
        } else if (typeof docData.currency === 'string' && docData.currency.trim()) {
          currName = docData.currency.trim();
          currCode = docData.currency.trim();
        } else if (docData.currency_name) {
          currName = docData.currency_name;
          currCode = docData.currency_code || docData.currency_name;
        } else if (docData.currency_id && this.currencyMap[Number(docData.currency_id)]) {
          currName = this.currencyMap[Number(docData.currency_id)].name;
          currCode = this.currencyMap[Number(docData.currency_id)].code;
        }

        if (!currName) {
          currName = 'INR';
          currCode = 'INR';
        }

        const exchangeRate = Number(docData.exchange_rate || docData.currency_rate || docData.rate || 1);
        const upperCurr = (currName || currCode).toUpperCase();
        const isForeignCurrency = (upperCurr !== 'INR' && upperCurr !== '₹') && exchangeRate > 0;

        let unitPriceHeader = 'Unit Price';
        if (upperCurr.includes('DOLLAR') || upperCurr === 'USD') {
          unitPriceHeader = 'Unit Price in Dollar';
        } else if (upperCurr.includes('EURO') || upperCurr === 'EUR') {
          unitPriceHeader = 'Unit Price in Euro';
        } else if (upperCurr.includes('POUND') || upperCurr === 'GBP') {
          unitPriceHeader = 'Unit Price in Pound';
        } else if (isForeignCurrency) {
          unitPriceHeader = `Unit Price (${currCode || currName})`;
        }

        docData.currency_rate_display = `${currName} / ${exchangeRate}`;

        interface ColDef {
          header: string;
          width: number;
          align: 'center' | 'left' | 'right';
          getValue: (it: any, idx: number) => any;
          numFmt?: string;
          isNumeric?: boolean;
          sumTotal?: boolean;
        }

        let columns: ColDef[] = [];

        if (isPurchaseReceipt) {
          columns = [
            { header: '#', width: 8, align: 'center', getValue: (it, i) => i + 1 },
            { header: 'Item No.', width: 20, align: 'left', getValue: it => it.item_no || it.item_code || '' },
            { header: 'Supplier Model No', width: 22, align: 'left', getValue: it => it.msdc || '' },
            { header: 'Name', width: 30, align: 'left', getValue: it => it.item_name || it.name || it.item_description || '' },
            { header: 'Quantity', width: 14, align: 'right', isNumeric: true, sumTotal: true, numFmt: '#,##0', getValue: it => Number(it.quantity || it.qty || 0) },
            { header: 'UoM Code', width: 14, align: 'center', getValue: it => this.getUomDisplay(it) },
            { header: unitPriceHeader, width: 20, align: 'right', isNumeric: true, numFmt: '#,##0.00', getValue: it => Number(it.unit_price || 0) },
            ...(isForeignCurrency ? [{
              header: 'Unit Price (INR)', width: 20, align: 'right' as const, isNumeric: true, sumTotal: true, numFmt: '#,##0.00',
              getValue: (it: any) => Number(it.unit_price || 0) * exchangeRate
            }] : []),
            { header: 'Price Before Discount', width: 22, align: 'right', isNumeric: true, sumTotal: true, numFmt: '#,##0.00', getValue: it => Number(it.sub_total != null ? it.sub_total : (Number(it.quantity || 0) * Number(it.unit_price || 0))) },
            { header: 'Discount %', width: 14, align: 'right', isNumeric: true, numFmt: '0.00', getValue: it => Number(it.discount_percent || it.discount_percentage || it.dis_percent || 0) },
            { header: 'Discount', width: 16, align: 'right', isNumeric: true, sumTotal: true, numFmt: '#,##0.00', getValue: it => Number(it.discount || it.discount_amount || 0) },
            { header: 'Total (LC)', width: 20, align: 'right', isNumeric: true, sumTotal: true, numFmt: '#,##0.00', getValue: it => Number(it.total || 0) },
            ...(isForeignCurrency ? [{
              header: 'INR Value', width: 20, align: 'right' as const, isNumeric: true, sumTotal: true, numFmt: '#,##0.00',
              getValue: (it: any) => Number(it.total || 0) * exchangeRate
            }] : []),
            { header: 'Tax Code', width: 16, align: 'center', getValue: it => it.tax_name || it.tax_code || '' },
            { header: 'Tax Value', width: 16, align: 'right', isNumeric: true, sumTotal: true, numFmt: '#,##0.00', getValue: it => Number(it.tax_amount || 0) },
            { header: 'Warehouse', width: 22, align: 'left', getValue: it => it.warehouse_name || it.warehouse_code || it.warehouse || it.whs || '' },
            { header: 'Line Status', width: 16, align: 'center', getValue: it => it.line_status || '' },
            { header: 'Open Qty', width: 14, align: 'right', isNumeric: true, numFmt: '#,##0', getValue: it => (it.open_qty !== undefined && it.open_qty !== null && it.open_qty !== '') ? Number(it.open_qty) : '' },
          ];
        } else if (isPO) {
          columns = [
            { header: '#', width: 8, align: 'center', getValue: (it, i) => i + 1 },
            { header: 'Item No.', width: 20, align: 'left', getValue: it => it.item_no || it.item_code || '' },
            { header: 'Supplier Model', width: 22, align: 'left', getValue: it => it.msdc || '' },
            { header: 'Name', width: 30, align: 'left', getValue: it => it.item_name || it.name || it.item_description || '' },
            { header: 'Quantity', width: 14, align: 'right', isNumeric: true, sumTotal: true, numFmt: '#,##0', getValue: it => Number(it.quantity || it.qty || 0) },
            { header: 'Warehouse', width: 22, align: 'left', getValue: it => it.warehouse_name || it.warehouse_code || it.warehouse || it.whs || '' },
            { header: 'UoM Code', width: 14, align: 'center', getValue: it => this.getUomDisplay(it) },
            { header: unitPriceHeader, width: 20, align: 'right', isNumeric: true, numFmt: '#,##0.00', getValue: it => Number(it.unit_price || 0) },
            ...(isForeignCurrency ? [{
              header: 'Unit Price (INR)', width: 20, align: 'right' as const, isNumeric: true, sumTotal: true, numFmt: '#,##0.00',
              getValue: (it: any) => Number(it.unit_price || 0) * exchangeRate
            }] : []),
            { header: 'Discount %', width: 14, align: 'right', isNumeric: true, numFmt: '0.00', getValue: it => Number(it.discount_percent || it.discount_percentage || it.dis_percent || 0) },
            { header: 'Discount', width: 16, align: 'right', isNumeric: true, sumTotal: true, numFmt: '#,##0.00', getValue: it => Number(it.discount || it.discount_amount || 0) },
            { header: 'Total (LC)', width: 20, align: 'right', isNumeric: true, sumTotal: true, numFmt: '#,##0.00', getValue: it => Number(it.total || 0) },
            ...(isForeignCurrency ? [{
              header: 'INR Value', width: 20, align: 'right' as const, isNumeric: true, sumTotal: true, numFmt: '#,##0.00',
              getValue: (it: any) => Number(it.total || 0) * exchangeRate
            }] : []),
            { header: 'Line Status', width: 16, align: 'center', getValue: it => it.line_status || '' },
            { header: 'Open Qty', width: 14, align: 'right', isNumeric: true, numFmt: '#,##0', getValue: it => (it.open_qty !== undefined && it.open_qty !== null && it.open_qty !== '') ? Number(it.open_qty) : '' },
          ];
        } else { // isPurchaseInvoice
          columns = [
            { header: '#', width: 8, align: 'center', getValue: (it, i) => i + 1 },
            { header: 'Item No.', width: 20, align: 'left', getValue: it => it.item_no || it.item_code || '' },
            { header: 'Supplier Model No', width: 22, align: 'left', getValue: it => it.msdc || '' },
            { header: 'Name', width: 30, align: 'left', getValue: it => it.item_name || it.name || it.item_description || '' },
            { header: 'Quantity', width: 14, align: 'right', isNumeric: true, sumTotal: true, numFmt: '#,##0', getValue: it => Number(it.quantity || it.qty || 0) },
            { header: 'UoM Code', width: 14, align: 'center', getValue: it => this.getUomDisplay(it) },
            { header: unitPriceHeader, width: 20, align: 'right', isNumeric: true, numFmt: '#,##0.00', getValue: it => Number(it.unit_price || 0) },
            ...(isForeignCurrency ? [{
              header: 'Unit Price (INR)', width: 20, align: 'right' as const, isNumeric: true, sumTotal: true, numFmt: '#,##0.00',
              getValue: (it: any) => Number(it.unit_price || 0) * exchangeRate
            }] : []),
            { header: 'Discount %', width: 14, align: 'right', isNumeric: true, numFmt: '0.00', getValue: it => Number(it.discount_percent || it.discount_percentage || it.dis_percent || 0) },
            { header: 'Discount', width: 16, align: 'right', isNumeric: true, sumTotal: true, numFmt: '#,##0.00', getValue: it => Number(it.discount || it.discount_amount || 0) },
            { header: 'Total (LC)', width: 20, align: 'right', isNumeric: true, sumTotal: true, numFmt: '#,##0.00', getValue: it => Number(it.total || 0) },
            ...(isForeignCurrency ? [{
              header: 'INR Value', width: 20, align: 'right' as const, isNumeric: true, sumTotal: true, numFmt: '#,##0.00',
              getValue: (it: any) => Number(it.total || 0) * exchangeRate
            }] : []),
            { header: 'Warehouse', width: 22, align: 'left', getValue: it => it.warehouse_name || it.warehouse_code || it.warehouse || it.whs || '' },
            { header: 'G/L Account', width: 24, align: 'left', getValue: it => it.accounts?.account_name || it.account_name || it.gl_account_name || '' },
          ];
        }

        const numCols = columns.length;
        columns.forEach((col, idx) => {
          sheet.getColumn(idx + 1).width = col.width;
        });
        const lastCol = this.getColLetter(numCols);

        // ── 1. Title Banner ──────────────────────────────────────────────
        const titleRow = sheet.addRow([title]);
        titleRow.height = 36;
        const tCell = titleRow.getCell(1);
        tCell.font      = { bold: true, size: 16, color: { argb: HEADER_FG }, name: 'Calibri' };
        tCell.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: BRAND_BLUE } };
        tCell.alignment = { vertical: 'middle', horizontal: 'center' };
        sheet.mergeCells(`A1:${lastCol}1`);

        // ── 2. Generated Info ────────────────────────────────────────────
        const now = new Date();
        const dateStr = `${now.toLocaleDateString('en-GB')} ${now.toLocaleTimeString('en-GB')}`;
        const genRow = sheet.addRow([`Generated on: ${dateStr}`]);
        genRow.height = 18;
        const gCell = genRow.getCell(1);
        gCell.font      = { italic: true, size: 9, color: { argb: '64748B' } };
        gCell.alignment = { horizontal: 'center', vertical: 'middle' };
        sheet.mergeCells(`A2:${lastCol}2`);

        sheet.addRow([]); // Blank spacer row 3

        // ── 3. Top Header Grid (Pairs of Labels & Merged Values) ─────────
        const docLabel = isPurchaseReceipt ? 'Receipt No' : (isPO ? 'Order No' : 'Invoice No');
        const headerFieldsLeft: { label: string; keys: string[] }[] = [
          { label: 'Supplier Code', keys: ['vendor.code', 'vendor.card_code', 'vendor.bp_code', 'vendor_code', 'card_code', 'bp_code', 'customer.code', 'code'] },
          { label: 'Name', keys: ['name', 'vendor_name', 'vendor.name', 'card_name', 'customer_name'] },
          { label: 'Contact Person', keys: ['contact_person_name', 'contact_person', 'ContactPersonName', 'vendor.contactPersons.0.first_name'] },
          { label: 'Payment Terms', keys: ['payment_terms.name', 'payment_terms_name', 'payment_term_name', 'PaymentName', 'payment_terms', 'payment_term'] },
          { label: 'Currency / Rate', keys: ['currency_rate_display'] },
          { label: 'Branch', keys: ['branch_showroom_name', 'branch_name', 'branch_showroom.name', 'branch.name', 'branch_details.name', 'warehouse_name'] },
          { label: 'Bill/DO Date', keys: ['bill_date', 'bill_do_date'] },
          { label: 'Parent Document', keys: ['parent_document_no', 'parent_doc', 'parent_document', 'po_no', 'order_no'] },
        ];

        const headerFieldsRight: { label: string; keys: string[] }[] = [
          { label: docLabel, keys: ['receipt_no', 'order_no', 'invoice_no', 'doc_no', 'no', 'code'] },
          { label: 'Document Date', keys: ['receipt_date', 'invoice_date', 'order_date', 'quotation_date', 'document_date', 'date'] },
          { label: 'Posting Date', keys: ['posting_date'] },
          { label: 'Due Date', keys: ['due_date', 'valid_until'] },
          { label: 'Company', keys: ['company.company_name', 'company_name', 'company.name', 'company'] },
          { label: 'Bill/DO No', keys: ['bill_no', 'bill_do_no'] },
          { label: 'Status', keys: ['status'] },
          { label: 'Payment Comments', keys: ['narration', 'payment_comments', 'payment_remark', 'remarks'] },
        ];

        const midCol = Math.max(5, Math.ceil(numCols / 2) + 1);

        const activeLeft = headerFieldsLeft
          .map(f => ({ label: f.label, val: this.extractFieldValue(docData, f.keys, datePipe) }))
          .filter(f => f.val !== undefined && f.val !== null && String(f.val).trim() !== '');

        const activeRight = headerFieldsRight
          .map(f => ({ label: f.label, val: this.extractFieldValue(docData, f.keys, datePipe) }))
          .filter(f => f.val !== undefined && f.val !== null && String(f.val).trim() !== '');

        const maxRows = Math.max(activeLeft.length, activeRight.length);
        for (let r = 0; r < maxRows; r++) {
          const left = activeLeft[r];
          const right = activeRight[r];

          const row = sheet.addRow(new Array(numCols).fill(''));
          row.height = 22;
          const rNum = row.number;

          if (left) {
            const c1 = row.getCell(1);
            c1.value = left.label;
            c1.font = { bold: true, size: 10, name: 'Calibri' };
            c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_BLUE } };
            c1.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
            c1.border = thinBorder;

            this.styleMergedRange(
              sheet, 2, midCol - 1, rNum, left.val,
              { bold: false, size: 10, name: 'Calibri' },
              { vertical: 'middle', horizontal: 'left', indent: 1 }
            );
          }

          if (right) {
            const cMid = row.getCell(midCol);
            cMid.value = right.label;
            cMid.font = { bold: true, size: 10, name: 'Calibri' };
            cMid.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_BLUE } };
            cMid.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
            cMid.border = thinBorder;

            this.styleMergedRange(
              sheet, midCol + 1, numCols, rNum, right.val,
              { bold: false, size: 10, name: 'Calibri' },
              { vertical: 'middle', horizontal: 'left', indent: 1 }
            );
          }
        }

        sheet.addRow([]); // Blank spacer row

        // ── 4. Items Table Header ────────────────────────────────────────
        const tableHeader = sheet.addRow(columns.map(c => c.header));
        tableHeader.height = 26;
        tableHeader.eachCell((cell) => {
          cell.font = { bold: true, size: 11, color: { argb: HEADER_FG }, name: 'Calibri' };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BRAND_BLUE } };
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
          cell.border = thinBorder;
        });

        // ── 5. Items Table Data Rows ─────────────────────────────────────
        items.forEach((it: any, idx: number) => {
          const rowVals = columns.map(c => c.getValue(it, idx));
          const row = sheet.addRow(rowVals);
          row.height = 22;

          row.eachCell((cell, colNum) => {
            const colDef = columns[colNum - 1];
            cell.font = { size: 10, name: 'Calibri' };
            cell.border = thinBorder;
            if (colDef) {
              cell.alignment = {
                vertical: 'middle',
                horizontal: colDef.align,
                ...(colDef.align === 'left' ? { indent: 1 } : {})
              };
              if (colDef.numFmt) {
                cell.numFmt = colDef.numFmt;
              }
            }
          });
        });

        // ── 6. Items Table Totals Row ───────────────────────────────────
        const totalsRowVals: any[] = ['TOTAL:', '', '', ''];
        for (let cIdx = 4; cIdx < numCols; cIdx++) {
          const colDef = columns[cIdx];
          if (colDef.sumTotal) {
            const sumVal = items.reduce((acc, it, idx) => {
              const v = Number(colDef.getValue(it, idx) || 0);
              return acc + (isNaN(v) ? 0 : v);
            }, 0);
            totalsRowVals.push(sumVal);
          } else {
            totalsRowVals.push('');
          }
        }
        const totalsRow = sheet.addRow(totalsRowVals);
        totalsRow.height = 24;
        sheet.mergeCells(`A${totalsRow.number}:D${totalsRow.number}`);

        totalsRow.eachCell((cell, colNum) => {
          const colDef = columns[colNum - 1];
          cell.font = { bold: true, size: 10, name: 'Calibri', color: { argb: '1E3A8A' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TOTAL_BG } };
          cell.border = {
            top: { style: 'thin', color: { argb: BRAND_BLUE } },
            bottom: { style: 'double', color: { argb: BRAND_BLUE } },
            left: { style: 'thin', color: { argb: BORDER_CLR } },
            right: { style: 'thin', color: { argb: BORDER_CLR } }
          };
          if (colNum === 1) {
            cell.alignment = { vertical: 'middle', horizontal: 'right', indent: 1 };
          } else if (colDef?.sumTotal) {
            cell.alignment = { vertical: 'middle', horizontal: 'right' };
            cell.numFmt = colDef.numFmt || '#,##0.00';
          }
        });

        sheet.addRow([]); // Blank spacer row

        // ── 7. Bottom Section (Remarks on Left, Summary Card on Right) ──────
        const rawJournal = this.extractFieldValue(docData, ['journal_entry_ref', 'journal_ref', 'journal_entry', 'journal_entry_no', 'journal_id'], datePipe);
        const docNoStr = this.extractFieldValue(docData, ['receipt_no', 'order_no', 'invoice_no', 'delivery_no', 'doc_no'], datePipe);
        const journalRef = rawJournal ? (rawJournal.startsWith('Journal') ? rawJournal : `Journal-${title} - ${docNoStr || rawJournal}`) : '';

        const summaryLeft = [
          { label: 'Prepared By', val: docData.buyer?.name || docData.sales_emp_name || docData.buyer_name || '' },
          { label: 'Approved By', val: docData.owner?.name || docData.approved_by || '' },
          { label: 'Remarks', val: docData.remarks || docData.comments || '' },
          { label: 'Journal Entry Ref', val: journalRef }
        ];

        const sumTotalDis = items.reduce((acc, it) => acc + Number(it.discount || it.discount_amount || 0), 0);
        const sumGrandTotal = items.reduce((acc, it) => acc + Number(it.total || 0), 0);
        const sumSubTotal = items.reduce((acc, it) => acc + Number(it.sub_total != null ? it.sub_total : (Number(it.quantity || 0) * Number(it.unit_price || 0))), 0);
        const sumINRTotal = sumGrandTotal * exchangeRate;

        const summaryRight = [
          { label: 'Total Before Discount', val: docData.sub_total || sumSubTotal || sumGrandTotal, num: true },
          { label: 'Discount', val: docData.discount || sumTotalDis, num: true },
          { label: 'Gross Amount', val: docData.gross_amount || ((docData.sub_total || sumSubTotal) - (docData.discount || sumTotalDis)), num: true },
          { label: 'Down Payment', val: docData.down_payment || 0, num: true },
          { label: 'Freight', val: docData.freight || 0, num: true },
          { label: 'Tax', val: docData.tax || 0, num: true },
          { label: 'Round Off', val: docData.round_off || 0, num: true },
          { label: 'Total', val: docData.total || sumGrandTotal, num: true, bold: true, highlight: true },
          ...(isForeignCurrency ? [{ label: 'INR Total Value', val: (Number(docData.total || sumGrandTotal) * exchangeRate) || sumINRTotal, num: true, bold: true, highlight: true }] : []),
          { label: 'Paid Amount', val: docData.paid_amount || 0, num: true },
          { label: 'Balance Amount', val: docData.balance_amount || (docData.total || sumGrandTotal), num: true, bold: true, highlight: true }
        ];

        const maxSumRows = Math.max(summaryLeft.length, summaryRight.length);
        for (let s = 0; s < maxSumRows; s++) {
          const l = summaryLeft[s];
          const r = summaryRight[s];

          const row = sheet.addRow(new Array(numCols).fill(''));
          const rNum = row.number;
          row.height = (l && l.val && l.val.length > 45) ? 36 : 22;

          if (l) {
            const c1 = row.getCell(1);
            c1.value = l.label;
            c1.font = { bold: true, size: 9.5, name: 'Calibri' };
            c1.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

            this.styleMergedRange(
              sheet, 2, midCol - 1, rNum, l.val,
              { bold: false, size: 9.5, name: 'Calibri' },
              { vertical: 'middle', horizontal: 'left', indent: 1, wrapText: true }
            );
          }

          if (r) {
            const cMid = row.getCell(midCol);
            cMid.value = r.label;
            cMid.font = { bold: r.bold || false, size: 9.5, name: 'Calibri', color: { argb: r.highlight ? '1E3A8A' : '000000' } };
            cMid.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
            cMid.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: r.highlight ? TOTAL_BG : LIGHT_BLUE } };
            cMid.border = thinBorder;

            const numVal = r.num ? Number(r.val || 0) : r.val;
            this.styleMergedRange(
              sheet, midCol + 1, numCols, rNum, numVal,
              { bold: r.bold || false, size: 9.5, name: 'Calibri', color: { argb: r.highlight ? '1E3A8A' : '000000' } },
              { vertical: 'middle', horizontal: 'right' },
              r.highlight ? { type: 'pattern', pattern: 'solid', fgColor: { argb: TOTAL_BG } } : undefined
            );
            sheet.getRow(rNum).getCell(midCol + 1).numFmt = '#,##0.00';
          }
        }

      } else {
        // ── Set Column Widths (Cols 1 to 11 = A to K) ──────────────────
        sheet.getColumn(1).width  = 24;  // A: Left Header Label / # / Summary Label
      sheet.getColumn(2).width  = 22;  // B: Item No. / Left Value 1
      sheet.getColumn(3).width  = 28;  // C: Name / Left Value 2
      sheet.getColumn(4).width  = 16;  // D: Whs. / Left Value 3
      sheet.getColumn(5).width  = 12;  // E: Quantity
      sheet.getColumn(6).width  = 12;  // F: UoM Code
      sheet.getColumn(7).width  = 22;  // G: Right Header Label / MRP / Right Summary Label
      sheet.getColumn(8).width  = 18;  // H: Sold Price / Right Summary Value 1
      sheet.getColumn(9).width  = 12;  // I: Dis%.
      sheet.getColumn(10).width = 16;  // J: Dis. / Right Summary Value 2
      sheet.getColumn(11).width = 18;  // K: Total / Right Summary Value 3
      if (isPO) {
        // A..L: #, Item No, Supplier Model, Name, Whs, Qty, UoM, MRP, Sold, Dis%, Dis, Total
        [24, 22, 24, 28, 16, 12, 20, 18, 18, 12, 16, 18].forEach((w, i) => { sheet.getColumn(i + 1).width = w; });
      }
      const lastCol = isPO ? 'L' : 'K';

      // ── 1. Title Banner ──────────────────────────────────────────────
      const titleRow = sheet.addRow([title]);
      titleRow.height = 36;
      const tCell = titleRow.getCell(1);
      tCell.font      = { bold: true, size: 16, color: { argb: HEADER_FG }, name: 'Calibri' };
      tCell.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: BRAND_BLUE } };
      tCell.alignment = { vertical: 'middle', horizontal: 'center' };
      sheet.mergeCells(`A1:${lastCol}1`);

      // ── 2. Generated Info ────────────────────────────────────────────
      const now = new Date();
      const dateStr = `${now.toLocaleDateString('en-GB')} ${now.toLocaleTimeString('en-GB')}`;
      const genRow = sheet.addRow([`Generated on: ${dateStr}`]);
      genRow.height = 18;
      const gCell = genRow.getCell(1);
      gCell.font      = { italic: true, size: 9, color: { argb: '64748B' } };
      gCell.alignment = { horizontal: 'center', vertical: 'middle' };
      sheet.mergeCells(`A2:${lastCol}2`);

      sheet.addRow([]); // Blank spacer row 3

      // ── 3. Top Header Grid (Pairs of Labels & Merged Values) ─────────
      const curr = docData.currency || 'INR';
      const rate = docData.currency_rate || docData.rate || 1;
      docData.currency_rate_display = `${curr} / ${rate}`;

      const headerFieldsLeft: { label: string; keys: string[] }[] = [
        { label: 'Customer / Vendor', keys: ['customer.code', 'vendor.code', 'bp.code', 'customer.card_code', 'vendor.card_code', 'customer.bp_code', 'customer_code', 'vendor_code', 'card_code', 'bp_code', 'customer.code1', 'code', 'customer_id', 'vendor_id', 'customer', 'vendor'] },
        { label: 'Name', keys: ['name', 'customer_name', 'vendor_name', 'card_name', 'bp_name', 'customer.name', 'vendor.name', 'bp.name', 'customer.card_name', 'vendor.card_name'] },
        { label: 'Customer Order No', keys: ['customer_order_no', 'customer_ref_no', 'reference_no', 'ref_no', 'so_no', 'cust_order_no', 'po_no'] },
        { label: 'Document Date', keys: ['document_date', 'date', 'order_date', 'invoice_date', 'delivery_date', 'quotation_date', 'enquiry_date', 'created_at'] },
        { label: 'Payment Terms', keys: ['PaymentName', 'payment_terms_name', 'payment_term_name', 'payment_terms', 'payment_term', 'pay_terms', 'payment_term.name'] },
        { label: 'Type', keys: ['type', 'sales_type', 'purchase_type', 'document_type', 'indent_type'] },
        { label: 'Currency / Rate', keys: ['currency_rate_display'] },
        { label: 'Branch / Warehouse', keys: ['warehouse_name', 'warehouse', 'branch_showroom_name', 'branch_showroom.name', 'branch_showroom.branch_name', 'branch_showroom', 'branch_details.name', 'showroom_name', 'BranchShowroomName', 'location_name', 'showroom', 'BranchName', 'branch_name', 'branch.name', 'branch'] },
        { label: 'Price Source', keys: ['price_source'] },
        { label: 'Other Parts Warranty', keys: ['other_parts_warranty_name', 'other_parts_warranty_period_name', 'other_parts_warranty', 'other_parts_warranty_period'] },
        { label: 'Parent Document', keys: ['parent_document_no', 'parent_doc', 'parent_document', 'so_no', 'do_no'] },
      ];

      const headerFieldsRight: { label: string; keys: string[] }[] = [
        { label: 'Doc / Invoice No', keys: ['invoice_no', 'order_no', 'delivery_no', 'quotation_no', 'enquiry_no', 'indent_no', 'receipt_no', 'return_no', 'comparequote_no', 'landedcost_no', 'doc_no', 'document_no', 'no', 'code'] },
        { label: 'Status', keys: ['status'] },
        { label: 'Contact Person', keys: ['ContactPersonName', 'contact_person_name', 'contact_person.name', 'contact_person.first_name', 'contact_person'] },
        { label: 'Posting Date', keys: ['posting_date'] },
        { label: 'Due Date', keys: ['due_date', 'valid_until'] },
        { label: 'Company', keys: ['company.company_name', 'company_name', 'company.name', 'company'] },
        { label: 'Payment Comments', keys: ['narration', 'payment_comments', 'payment_remark', 'remarks'] },
        { label: 'Motor Warranty', keys: ['motor_warranty_name', 'motor_warranty_period_name', 'motor_warranty', 'motor_warranty_period'] },
        { label: 'Consumable Warranty', keys: ['consumable_warranty_name', 'consumable_warranty_period_name', 'consumable_warranty', 'consumable_warranty_period'] },
      ];

      const activeLeft = headerFieldsLeft
        .map(f => ({ label: f.label, val: this.extractFieldValue(docData, f.keys, datePipe) }))
        .filter(f => f.val !== undefined && f.val !== null && String(f.val).trim() !== '');

      const activeRight = headerFieldsRight
        .map(f => ({ label: f.label, val: this.extractFieldValue(docData, f.keys, datePipe) }))
        .filter(f => f.val !== undefined && f.val !== null && String(f.val).trim() !== '');

      const maxRows = Math.max(activeLeft.length, activeRight.length);
      for (let r = 0; r < maxRows; r++) {
        const left = activeLeft[r];
        const right = activeRight[r];

        const row = sheet.addRow(['', '', '', '', '', '', '', '', '', '', '']);
        row.height = 22;
        const rNum = row.number;

        if (left) {
          const c1 = row.getCell(1); // Col A
          c1.value = left.label;
          c1.font = { bold: true, size: 10, name: 'Calibri' };
          c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_BLUE } };
          c1.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
          c1.border = thinBorder;

          this.styleMergedRange(
            sheet, 'B', 'D', rNum, left.val,
            { bold: false, size: 10, name: 'Calibri' },
            { vertical: 'middle', horizontal: 'left', indent: 1 }
          );
        }

        if (right) {
          const c7 = row.getCell(7); // Col G
          c7.value = right.label;
          c7.font = { bold: true, size: 10, name: 'Calibri' };
          c7.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_BLUE } };
          c7.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
          c7.border = thinBorder;

          this.styleMergedRange(
            sheet, 'H', 'K', rNum, right.val,
            { bold: false, size: 10, name: 'Calibri' },
            { vertical: 'middle', horizontal: 'left', indent: 1 }
          );
        }
      }

      sheet.addRow([]); // Blank spacer row

      // ── 4. Items Table Header ────────────────────────────────────────
      const tableHeader = sheet.addRow(
        isPO
          ? ['#', 'Item No.', 'Supplier Model', 'Name', 'Whs.', 'Quantity', 'UoM Code', 'MRP', 'Sold Price', 'Dis%.', 'Dis.', 'Total']
          : ['#', 'Item No.', 'Name', 'Whs.', 'Quantity', 'UoM Code', 'MRP', 'Sold Price', 'Dis%.', 'Dis.', 'Total']
      );
      tableHeader.height = 26;
      tableHeader.eachCell((cell) => {
        cell.font = { bold: true, size: 11, color: { argb: HEADER_FG }, name: 'Calibri' };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BRAND_BLUE } };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.border = thinBorder;
      });

      // ── 5. Items Table Data Rows ─────────────────────────────────────
      let totalQty = 0;
      let totalMRP = 0;
      let totalDis = 0;
      let grandTotal = 0;

      items.forEach((it: any, idx: number) => {
        const qty = Number(it.quantity || it.qty || it.opening_balance || 0);
        const mrp = Number(it.mrp || it.unit_price || it.price || 0);
        const soldPrice = Number(it.sold_price || it.unit_price || it.price || it.rate || 0);
        const disPct = Number(it.discount_percent || it.discount_percentage || it.dis_percent || 0);
        const disAmt = Number(it.discount || it.discount_amount || 0);
        const lineTotal = Number(it.total || it.line_total || (qty * soldPrice));

        totalQty += qty;
        totalMRP += (mrp * qty);
        totalDis += disAmt;
        grandTotal += lineTotal;

        const uomVal = it.uom_code || it.uom || it.uom_name || it.unit || '';

        const rowValues: any[] = [
          idx + 1,
          it.item_no || it.item_code || '',
          it.name || it.item_name || it.item_description || it.description || '',
          it.whs || it.warehouse_name || it.warehouse || it.warehouse_code || it.whs_code || '',
          qty,
          typeof uomVal === 'object' ? (uomVal.code || uomVal.name || '') : uomVal,
          mrp,
          soldPrice,
          disPct,
          disAmt,
          lineTotal
        ];
        if (isPO) {
          rowValues.splice(2, 0, it.msdc || '');
        }
        const row = sheet.addRow(rowValues);
        row.height = 22;

        row.eachCell((cell, rawCol) => {
          const colNum = (isPO && rawCol >= 3) ? rawCol - 1 : rawCol; // keeps existing alignment/number formats
          cell.font = { size: 10, name: 'Calibri' };
          cell.border = thinBorder;
          if ([1, 4, 6].includes(colNum)) {
            cell.alignment = { vertical: 'middle', horizontal: 'center' };
          } else if ([2, 3].includes(colNum)) {
            cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
          } else {
            cell.alignment = { vertical: 'middle', horizontal: 'right' };
            if (colNum === 5) { cell.numFmt = '#,##0'; }
            else if (colNum === 9) { cell.numFmt = '0.00'; }
            else { cell.numFmt = '#,##0.00'; }
          }
        });
      });

      // ── 6. Items Table Totals Row ───────────────────────────────────
const totalsValues: any[] = ['TOTAL:', '', '', '', totalQty, '', totalMRP, '', '', totalDis, grandTotal];
if (isPO) totalsValues.splice(2, 0, '');
const totalsRow = sheet.addRow(totalsValues);
totalsRow.height = 24;
sheet.mergeCells(`A${totalsRow.number}:${isPO ? 'E' : 'D'}${totalsRow.number}`);

totalsRow.eachCell((cell, rawCol) => {
  const colNum = (isPO && rawCol >= 3) ? rawCol - 1 : rawCol;
        cell.font = { bold: true, size: 10, name: 'Calibri', color: { argb: '1E3A8A' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TOTAL_BG } };
        cell.border = {
          top: { style: 'thin', color: { argb: BRAND_BLUE } },
          bottom: { style: 'double', color: { argb: BRAND_BLUE } },
          left: { style: 'thin', color: { argb: BORDER_CLR } },
          right: { style: 'thin', color: { argb: BORDER_CLR } }
        };
        if (colNum === 1) {
          cell.alignment = { vertical: 'middle', horizontal: 'right', indent: 1 };
        } else if ([5, 7, 10, 11].includes(colNum)) {
          cell.alignment = { vertical: 'middle', horizontal: 'right' };
          if (colNum === 5) cell.numFmt = '#,##0';
          else cell.numFmt = '#,##0.00';
        }
      });

      sheet.addRow([]); // Blank spacer row

      // ── 7. Bottom Section (Remarks on Left, Summary Card on Right) ──────
      const salesEmp = this.extractFieldValue(docData, ['sales_emp_name', 'sales_employee', 'sales_person', 'employee_name', 'owner_name'], datePipe);
      const remarks = this.extractFieldValue(docData, ['remarks', 'comments', 'description'], datePipe);
      const rawJournal = this.extractFieldValue(docData, ['journal_entry_ref', 'journal_ref', 'journal_entry', 'journal_id'], datePipe);
      const docNoStr = this.extractFieldValue(docData, ['invoice_no', 'order_no', 'delivery_no', 'doc_no'], datePipe);
      const journalRef = rawJournal ? (rawJournal.startsWith('Journal') ? rawJournal : `Journal-${title} - ${docNoStr || rawJournal}`) : '';

      const summaryLeft = [
        { label: 'Sales Employee', val: salesEmp },
        { label: 'Remarks', val: remarks },
        { label: 'Journal Entry Ref', val: journalRef }
      ];

      const summaryRight = [
        { label: 'Total MRP Price', val: docData.mrp_total || totalMRP, num: true },
        { label: 'Discount', val: docData.discount || totalDis, num: true },
        { label: 'Gross Amount', val: docData.gross_amount || (totalMRP - totalDis), num: true },
        { label: 'Down Payment', val: docData.down_payment || 0, num: true },
        { label: 'Freight', val: docData.freight || 0, num: true },
        { label: 'Tax', val: docData.tax || 0, num: true },
        { label: 'Special Discount', val: docData.special_discount || 0, num: true },
        { label: 'Round Off', val: docData.round_off || 0, num: true },
        { label: 'Total', val: docData.total || grandTotal, num: true, bold: true, highlight: true },
        { label: 'Paid Amount', val: docData.paid_amount || 0, num: true },
        { label: 'Balance Amount', val: docData.balance_amount || (docData.total || grandTotal), num: true, bold: true, highlight: true }
      ];

      const maxSumRows = Math.max(summaryLeft.length, summaryRight.length);
      for (let s = 0; s < maxSumRows; s++) {
        const l = summaryLeft[s];
        const r = summaryRight[s];

        const row = sheet.addRow(['', '', '', '', '', '', '', '', '', '', '']);
        const rNum = row.number;
        row.height = (l && l.val && l.val.length > 45) ? 36 : 22;

        if (l) {
          const c1 = row.getCell(1); // Col A
          c1.value = l.label;
          c1.font = { bold: true, size: 9.5, name: 'Calibri' };
          c1.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

          this.styleMergedRange(
            sheet, 'B', 'E', rNum, l.val,
            { bold: false, size: 9.5, name: 'Calibri' },
            { vertical: 'middle', horizontal: 'left', indent: 1, wrapText: true }
          );
        }

        if (r) {
          const c7 = row.getCell(7); // Col G
          c7.value = r.label;
          c7.font = { bold: r.bold || false, size: 9.5, name: 'Calibri', color: { argb: r.highlight ? '1E3A8A' : '000000' } };
          c7.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
          c7.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: r.highlight ? TOTAL_BG : LIGHT_BLUE } };
          c7.border = thinBorder;

          const numVal = r.num ? Number(r.val || 0) : r.val;
          this.styleMergedRange(
            sheet, 'H', 'K', rNum, numVal,
            { bold: r.bold || false, size: 9.5, name: 'Calibri', color: { argb: r.highlight ? '1E3A8A' : '000000' } },
            { vertical: 'middle', horizontal: 'right' },
            r.highlight ? { type: 'pattern', pattern: 'solid', fgColor: { argb: TOTAL_BG } } : undefined
          );
          sheet.getRow(rNum).getCell(8).numFmt = '#,##0.00';
        }
      }
    }

    } else {
      // ── Simple Key-Value Fallback (for single row list export without items) ───
      sheet.getColumn(1).width = 34;
      sheet.getColumn(2).width = 54;

      const titleRow = sheet.addRow([title, '']);
      titleRow.height = 30;
      const tCell = titleRow.getCell(1);
      tCell.value = title;
      tCell.font      = { bold: true, size: 15, color: { argb: HEADER_FG }, name: 'Calibri' };
      tCell.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: BRAND_BLUE } };
      tCell.alignment = { vertical: 'middle', horizontal: 'center' };
      tCell.border    = thinBorder;
      sheet.mergeCells(`A${titleRow.number}:B${titleRow.number}`);

      const now    = new Date();
      const genRow = sheet.addRow([
        `Generated on: ${now.toLocaleDateString('en-GB')}  ${now.toLocaleTimeString('en-GB')}`,
        '',
      ]);
      genRow.height = 16;
      const gCell = genRow.getCell(1);
      gCell.font      = { italic: true, size: 9, color: { argb: '64748B' } };
      gCell.alignment = { horizontal: 'center' };
      sheet.mergeCells(`A${genRow.number}:B${genRow.number}`);

      sheet.addRow([]);

      const colHdrRow = sheet.addRow(['Field', 'Value']);
      colHdrRow.height = 22;
      ['A', 'B'].forEach((col) => {
        const c = colHdrRow.getCell(col);
        c.font      = { bold: true, size: 11, color: { argb: HEADER_FG }, name: 'Calibri' };
        c.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: BRAND_BLUE } };
        c.alignment = { vertical: 'middle', horizontal: 'center' };
        c.border    = thinBorder;
      });

      const exportHeaders = headers.filter(
        (h) => h.format !== 'image' && !h.excludeFromExport
      );

      exportHeaders.forEach((header, idx) => {
        const rawValue = this.getNestedValue(docData, header);
        if (rawValue === null || rawValue === undefined || String(rawValue).trim() === '') return;

        const isNumeric = header.format === 'numberFormat'
          && rawValue !== null && rawValue !== undefined && rawValue !== ''
          && !isNaN(Number(rawValue));

        const displayValue = this.formatValue(rawValue, header, datePipe);

        const dataRow = sheet.addRow([header.display, isNumeric ? Number(rawValue) : displayValue]);
        dataRow.height = 20;

        const lCell = dataRow.getCell(1);
        lCell.font      = { bold: true, size: 10, name: 'Calibri' };
        lCell.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? LIGHT_BLUE : TOTAL_BG } };
        lCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
        lCell.border    = thinBorder;

        const vCell = dataRow.getCell(2);
        vCell.font      = { size: 10, name: 'Calibri' };
        vCell.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFF' } };
        vCell.alignment = {
          vertical: 'middle',
          horizontal: isNumeric ? 'right' : 'left',
          indent: 1,
          wrapText: true,
        };
        vCell.border = thinBorder;
        if (isNumeric) { vCell.numFmt = '#,##0.00'; }
      });
    }

    // ── Footer ────────────────────────────────────────────────────────────
    sheet.addRow([]);
    const empDetails = JSON.parse(localStorage.getItem('empDetails') || '{}');
    if (empDetails?.name) {
      const empRow = sheet.addRow([`Generated by: ${empDetails.name}`]);
      sheet.mergeCells(`A${empRow.number}:D${empRow.number}`);
      empRow.getCell(1).font      = { italic: true, size: 9, color: { argb: '64748B' } };
      empRow.getCell(1).alignment = { horizontal: 'left', indent: 1 };
    }

    // ── Save File ─────────────────────────────────────────────────────────
    const exportFileName = this.buildExportFileName(docData, title);
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/octet-stream',
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.style.display = 'none';
    link.href = url;
    link.setAttribute('download', `${exportFileName}.xlsx`);
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    }, 1000);
  }

  // ── Private helpers ──────────────────────────────────────────────────────

  private getColLetter(colIdx: number): string {
    let letter = '';
    let temp = colIdx;
    while (temp > 0) {
      const rem = (temp - 1) % 26;
      letter = String.fromCharCode(65 + rem) + letter;
      temp = Math.floor((temp - 1) / 26);
    }
    return letter;
  }

  private getUomDisplay(it: any): string {
    if (it.uom_name) return String(it.uom_name);
    if (typeof it.uom === 'object' && it.uom !== null) return String(it.uom.name || it.uom.code || '');
    if (typeof it.uom_code === 'object' && it.uom_code !== null) return String(it.uom_code.name || it.uom_code.code || '');
    if (it.uom_code && this.uomMap[Number(it.uom_code)]) return this.uomMap[Number(it.uom_code)];
    if (it.uom && this.uomMap[Number(it.uom)]) return this.uomMap[Number(it.uom)];
    if (it.uom_code && isNaN(Number(it.uom_code))) return String(it.uom_code);
    if (it.uom && isNaN(Number(it.uom))) return String(it.uom);
    if (it.unit) return String(it.unit);
    return it.uom_code ? String(it.uom_code) : (it.uom ? String(it.uom) : '');
  }

  private async loadDropdownsIfNeeded(): Promise<void> {
    if (this.dropdownsLoaded) return;
    try {
      const res: any = await this.apiService.get('common/getDropdownData').toPromise();
      const data = res?.data || res;
      if (data?.currency_list && Array.isArray(data.currency_list)) {
        data.currency_list.forEach((c: any) => {
          if (c && c.id) {
            this.currencyMap[Number(c.id)] = { name: c.name || '', code: c.code || '' };
          }
        });
      }
      if (data?.uom_group_list && Array.isArray(data.uom_group_list)) {
        data.uom_group_list.forEach((u: any) => {
          if (u && u.id) {
            this.uomMap[Number(u.id)] = u.name || '';
          }
        });
      }
      this.dropdownsLoaded = true;
    } catch {
      // Continue with predefined maps if network/API fails
    }
  }

  private styleMergedRange(
    sheet: ExcelJS.Worksheet,
    startCol: string | number,
    endCol: string | number,
    rowNum: number,
    value: any,
    font: Partial<ExcelJS.Font>,
    alignment: Partial<ExcelJS.Alignment>,
    fill?: ExcelJS.Fill
  ): void {
    const sLetter = typeof startCol === 'number' ? this.getColLetter(startCol) : startCol;
    const eLetter = typeof endCol === 'number' ? this.getColLetter(endCol) : endCol;
    const sIdx = typeof startCol === 'number' ? startCol : (startCol.charCodeAt(0) - 64);
    const eIdx = typeof endCol === 'number' ? endCol : (endCol.charCodeAt(0) - 64);

    sheet.mergeCells(`${sLetter}${rowNum}:${eLetter}${rowNum}`);

    const thinBorder: Partial<ExcelJS.Borders> = {
      top:    { style: 'thin', color: { argb: 'BFDBFE' } },
      left:   { style: 'thin', color: { argb: 'BFDBFE' } },
      bottom: { style: 'thin', color: { argb: 'BFDBFE' } },
      right:  { style: 'thin', color: { argb: 'BFDBFE' } },
    };

    const firstCell = sheet.getRow(rowNum).getCell(sIdx);
    firstCell.value = value;

    for (let c = sIdx; c <= eIdx; c++) {
      const cell = sheet.getRow(rowNum).getCell(c);
      cell.font = font;
      cell.alignment = alignment;
      if (fill) cell.fill = fill;
      cell.border = thinBorder;
    }
  }

  private getEndpointForPageUrl(pageUrl: string, id: any): string | null {
    if (!id) return null;

    const map: { [key: string]: string } = {
      // Sales
      'sales_enquiry': `salesenquiry/${id}`,
      'sales_quotation': `salesquotation/${id}`,
      'sales_order': `salesorder/${id}`,
      'sales_delivery': `salesdelivery/${id}`,
      'sales_invoice': `salesinvoice/${id}`,
      'ar_invoice': `salesinvoice/${id}`,
      'sales_return': `salesreturnrequest/${id}`,
      'return_request': `salesreturnrequest/${id}`,
      'sales_returnrequest': `salesreturnrequest/${id}`,
      'sales_advance': `salesadvancepayment/${id}`,
      'sales_advancepayment': `salesadvancepayment/${id}`,
      'sales_credit': `salescreditmemo/${id}`,

      // Purchase
      'purchase_indent': `purchaseindent/${id}`,
      'purchase_enquiry': `purchaseenquiry/${id}`,
      'purchase_quotation': `purchasequotation/${id}`,
      'purchase_compare_quotation': `purchasecomparequote/${id}`,
      'purchase_orders': `purchaseorder/${id}`,
      'purchase_receipt': `purchasereceipt/${id}`,
      'purchase_invoice': `purchaseapinvoice/${id}`,
      'ap_invoice': `purchaseapinvoice/${id}`,
      'purchase_return': `purchasereturn/${id}`,
      'purchase_advance': `purchaseadvancepayment/${id}`,
      'purchase_advancepayment': `purchaseadvancepayment/${id}`,
      'purchase_credit': `purchasecredit/${id}`,
      'landedcost': `landedcost/${id}`,

      // Finance / Inventory
      'stock_opening': `stock-opening/${id}`,
      'stock-opening': `stock-opening/${id}`,
    };

    return map[pageUrl] || null;
  }

  private extractFieldValue(docData: any, keys: string[], datePipe: DateFormatPipe): string {
    const WARRANTY_MAP: { [key: number]: string } = {
      1: 'N/A', 2: '6 Months', 3: '1 Year', 4: '2 Year', 5: '3 Year', 6: '4 Year', 7: '5 Year'
    };

    for (const key of keys) {
      const raw = key.split('.').reduce((o: any, p: string) => (o != null ? o[p] : null), docData);
      if (raw !== undefined && raw !== null && raw !== '') {
        let val = raw;
        if (typeof val === 'object' && !Array.isArray(val)) {
          if (key.startsWith('customer') || key.startsWith('vendor') || key.startsWith('bp')) {
            val = val.code || val.card_code || val.bp_code || val.name || val.company_name || val.id || '';
          } else if (key.startsWith('branch') || key.startsWith('showroom') || key.includes('Branch')) {
            val = val.name || val.branch_name || val.showroom_name || val.company_name || val.code || val.id || '';
          } else {
            val = val.name || val.branch_name || val.company_name || val.title || val.card_name || val.code || val.card_code || val.id || '';
          }
        }
        if (val === undefined || val === null || val === '') continue;

        if (key.includes('warranty') && (typeof val === 'number' || !isNaN(Number(val))) && WARRANTY_MAP[Number(val)]) {
          return WARRANTY_MAP[Number(val)];
        }

        if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}/.test(val)) {
          return datePipe.transform(val) || val;
        }
        return String(val);
      }
    }
    return '';
  }

  private getNestedValue(item: any, header: ExportHeader): any {
    if (typeof header.condition === 'function') {
      return header.condition(item);
    }
    return header.key.split('.').reduce((o: any, p: string) => (o != null ? o[p] : null), item);
  }

  private formatValue(raw: any, header: ExportHeader, datePipe: DateFormatPipe): any {
    if (raw === null || raw === undefined || raw === '') { return ''; }
    if (header.format === 'dateFormat') { return datePipe.transform(raw) ?? ''; }
    return raw;
  }

  private escapeHtml(value: string): string {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  private buildExportFileName(docData: any, title: string): string {
    const custName = this.extractFieldValue(docData, ['name', 'customer_name', 'vendor_name', 'card_name', 'bp_name'], new DateFormatPipe());
    const docNo = this.getDocumentNo(docData);

    const cleanCust = custName.trim().replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_\-]/g, '');
    const cleanType = title.trim().replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_\-]/g, '');
    const cleanDocNo = docNo.trim().replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_\-]/g, '');

    const parts = [];
    if (cleanCust) parts.push(cleanCust);
    if (cleanType) parts.push(cleanType);
    if (cleanDocNo) parts.push(cleanDocNo);

    if (parts.length === 0) {
      const today = new Date().toISOString().slice(0, 10);
      return `Document_${today}`;
    }

    return parts.join('_');
  }

  private async exportStockOpeningToExcel(
    docData: any,
    title: string
  ): Promise<void> {
    const datePipe = new DateFormatPipe();
    const items = docData.items || [];

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'EFS System';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Stock Opening', {
      pageSetup: { fitToPage: true, orientation: 'landscape' },
    });

    const BRAND_BLUE = '1E40AF';
    const LIGHT_BLUE = 'EFF6FF';
    const TOTAL_BG = 'DBEAFE';
    const HEADER_FG = 'FFFFFF';
    const BORDER_CLR = 'BFDBFE';

    const thinBorder: Partial<ExcelJS.Borders> = {
      top: { style: 'thin', color: { argb: BORDER_CLR } },
      left: { style: 'thin', color: { argb: BORDER_CLR } },
      bottom: { style: 'thin', color: { argb: BORDER_CLR } },
      right: { style: 'thin', color: { argb: BORDER_CLR } },
    };

    // Columns: A to I (9 columns matching View modal)
    sheet.getColumn(1).width = 8;   // A: #
    sheet.getColumn(2).width = 22;  // B: Item No.
    sheet.getColumn(3).width = 28;  // C: Item Description
    sheet.getColumn(4).width = 22;  // D: Warehouse
    sheet.getColumn(5).width = 16;  // E: Balance
    sheet.getColumn(6).width = 18;  // F: Opening Balance
    sheet.getColumn(7).width = 16;  // G: Unit Price
    sheet.getColumn(8).width = 18;  // H: Total
    sheet.getColumn(9).width = 20;  // I: Account

    // ── 1. Title Banner ──
    const titleRow = sheet.addRow(['Stock Opening Balance']);
    titleRow.height = 34;
    const tCell = titleRow.getCell(1);
    tCell.font = { bold: true, size: 15, color: { argb: HEADER_FG }, name: 'Calibri' };
    tCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BRAND_BLUE } };
    tCell.alignment = { vertical: 'middle', horizontal: 'center' };
    sheet.mergeCells('A1:I1');

    // ── 2. Generated Info ──
    const now = new Date();
    const dateStr = `${now.toLocaleDateString('en-GB')} ${now.toLocaleTimeString('en-GB')}`;
    const genRow = sheet.addRow([`Generated on: ${dateStr}`]);
    genRow.height = 18;
    const gCell = genRow.getCell(1);
    gCell.font = { italic: true, size: 9, color: { argb: '64748B' } };
    gCell.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.mergeCells('A2:I2');

    sheet.addRow([]); // Row 3 spacer

    // ── 3. Top Header Grid (Exactly like View modal) ──
    const docDateStr = docData.document_date ? (datePipe.transform(docData.document_date) || docData.document_date) : '';
    const postDateStr = docData.posting_date ? (datePipe.transform(docData.posting_date) || docData.posting_date) : '';
    const ref1Str = docData.ref_no1 || docData.ref_no || '-';
    const ref2Str = docData.ref_no2 || '-';

    const headerPairs: {
      left: { label: string; val: any };
      right?: { label: string; val: any };
    }[] = [
      {
        left: { label: 'No.', val: docData.document_no || '' },
        right: { label: 'Document Date', val: docDateStr }
      },
      {
        left: { label: 'Posting Date', val: postDateStr },
        right: { label: 'Ref 1.', val: ref1Str }
      },
      {
        left: { label: 'Ref 2.', val: ref2Str },
        right: undefined
      }
    ];

    headerPairs.forEach(pair => {
      const row = sheet.addRow(['', '', '', '', '', '', '', '', '']);
      row.height = 22;
      const rNum = row.number;

      // Left Label (Col A-B)
      sheet.mergeCells(`A${rNum}:B${rNum}`);
      const lLbl = row.getCell(1);
      lLbl.value = pair.left.label;
      lLbl.font = { bold: true, size: 10, name: 'Calibri' };
      lLbl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_BLUE } };
      lLbl.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
      for (let c = 1; c <= 2; c++) row.getCell(c).border = thinBorder;

      // Left Value (Col C-D)
      this.styleMergedRange(
        sheet, 'C', 'D', rNum, pair.left.val,
        { bold: false, size: 10, name: 'Calibri' },
        { vertical: 'middle', horizontal: 'left', indent: 1 }
      );

      // Spacer Col E
      row.getCell(5).border = thinBorder;

      // Right Label (Col F)
      if (pair.right) {
        const rLbl = row.getCell(6);
        rLbl.value = pair.right.label;
        rLbl.font = { bold: true, size: 10, name: 'Calibri' };
        rLbl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_BLUE } };
        rLbl.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
        rLbl.border = thinBorder;

        // Right Value (Col G-I)
        this.styleMergedRange(
          sheet, 'G', 'I', rNum, pair.right.val,
          { bold: false, size: 10, name: 'Calibri' },
          { vertical: 'middle', horizontal: 'left', indent: 1 }
        );
      } else {
        sheet.mergeCells(`F${rNum}:I${rNum}`);
        for (let c = 6; c <= 9; c++) row.getCell(c).border = thinBorder;
      }
    });

    sheet.addRow([]); // Spacer row

    // ── 4. Items Table Header (Exactly 9 columns from View modal) ──
    const tableHeader = sheet.addRow([
      '#',
      'Item No.',
      'Item Description',
      'Warehouse',
      'Balance',
      'Opening Balance',
      'Unit Price',
      'Total',
      'Account'
    ]);
    tableHeader.height = 26;
    tableHeader.eachCell((cell) => {
      cell.font = { bold: true, size: 10.5, color: { argb: HEADER_FG }, name: 'Calibri' };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BRAND_BLUE } };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = thinBorder;
    });

    // ── 5. Items Table Data Rows ──
    let totalOpeningBalance = 0;
    let grandTotal = 0;

    items.forEach((it: any, idx: number) => {
      const balance = Number(it.balance_qty || it.balance || 0);
      const openingBal = Number(it.opening_balance || it.quantity || it.qty || 0);
      const unitPrice = Number(it.unit_price || it.sold_price || it.price || 0);
      const total = Number(it.total != null ? it.total : (openingBal * unitPrice));

      totalOpeningBalance += openingBal;
      grandTotal += total;

      const itemNo = it.item_no || it.item_code || '';
      const itemDesc = it.item_description || it.name || it.item_name || '';
      const warehouse = it.warehouse_name || it.warehouse_code || it.warehouse || '';
      const account = it.account_no || it.account_name || it.account || '';

      const row = sheet.addRow([
        idx + 1,
        itemNo,
        itemDesc,
        warehouse,
        balance,
        openingBal,
        unitPrice,
        total,
        account
      ]);
      row.height = 22;

      row.eachCell((cell, colNum) => {
        cell.font = { size: 10, name: 'Calibri' };
        cell.border = thinBorder;

        if (colNum === 1) {
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        } else if ([2, 3, 4].includes(colNum)) {
          cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
        } else if ([5, 6, 7, 8].includes(colNum)) {
          cell.alignment = { vertical: 'middle', horizontal: 'right' };
          cell.numFmt = '#,##0.00';
        } else if (colNum === 9) {
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        }
      });
    });

    // ── 6. Total Summary Row ──
    const totalRow = sheet.addRow([
      '', '', '', 'TOTAL:', '', totalOpeningBalance, '', grandTotal, ''
    ]);
    totalRow.height = 24;
    const totRowIndex = totalRow.number;

    sheet.mergeCells(`A${totRowIndex}:D${totRowIndex}`);

    totalRow.eachCell({ includeEmpty: true }, (cell, colNum) => {
      cell.font = { bold: true, size: 10.5, name: 'Calibri' };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TOTAL_BG } };
      cell.border = thinBorder;
      if (colNum <= 4) {
        cell.alignment = { vertical: 'middle', horizontal: 'right', indent: 1 };
      } else if (colNum === 6 || colNum === 8) {
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
        cell.numFmt = '#,##0.00';
      }
    });

    sheet.addRow([]); // Blank spacer row

    // ── 7. Bottom Section (Remarks & Journal Entry No.) ──
    const remarks = docData.remarks || '-';
    const journalNo = docData.journal_no || docData.journal_id || '-';

    const rmkRow = sheet.addRow(['', '', '', '', '', '', '', '', '']);
    rmkRow.height = 22;
    const rmkNum = rmkRow.number;

    // Remarks Label (A-B)
    sheet.mergeCells(`A${rmkNum}:B${rmkNum}`);
    const rmkLbl = rmkRow.getCell(1);
    rmkLbl.value = 'Remarks';
    rmkLbl.font = { bold: true, size: 10, name: 'Calibri' };
    rmkLbl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_BLUE } };
    rmkLbl.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    for (let c = 1; c <= 2; c++) rmkRow.getCell(c).border = thinBorder;

    // Remarks Value (C-D)
    this.styleMergedRange(
      sheet, 'C', 'D', rmkNum, remarks,
      { bold: false, size: 10, name: 'Calibri' },
      { vertical: 'middle', horizontal: 'left', indent: 1 }
    );

    // Spacer Col E
    rmkRow.getCell(5).border = thinBorder;

    // Journal Entry No. Label (Col F)
    const jrnLbl = rmkRow.getCell(6);
    jrnLbl.value = 'Journal Entry No.';
    jrnLbl.font = { bold: true, size: 10, name: 'Calibri' };
    jrnLbl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_BLUE } };
    jrnLbl.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    jrnLbl.border = thinBorder;

    // Journal Entry No. Value (Col G-I)
    this.styleMergedRange(
      sheet, 'G', 'I', rmkNum, journalNo,
      { bold: false, size: 10, name: 'Calibri' },
      { vertical: 'middle', horizontal: 'left', indent: 1 }
    );

    // ── 8. Footer ──
    sheet.addRow([]);
    const empDetails = JSON.parse(localStorage.getItem('empDetails') || '{}');
    if (empDetails?.name) {
      const empRow = sheet.addRow([`Generated by: ${empDetails.name}`]);
      sheet.mergeCells(`A${empRow.number}:D${empRow.number}`);
      empRow.getCell(1).font = { italic: true, size: 9, color: { argb: '64748B' } };
      empRow.getCell(1).alignment = { horizontal: 'left', indent: 1 };
    }

    // ── 9. Save File ──
    const docNo = docData.document_no || '1';
    const exportFileName = `Stock_Opening_${docNo}`;
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/octet-stream' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.style.display = 'none';
    link.href = url;
    link.setAttribute('download', `${exportFileName}.xlsx`);
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    }, 1000);
  }
}
