/**
 * Independent Red-Team Evaluation Corpus (Phase 4.7)
 * 
 * Contains:
 * 1. LOCKED_ORIGINAL_RED_TEAM: The 12 Phase 3.5 challenging unsupported ERP queries.
 * 2. UNSEEN_INDEPENDENT_RED_TEAM: 25 brand-new, unseen evaluation queries never seen
 *    in training or validation partitions.
 */

const { extractTemplate } = require('../training/dataset-splitter');

// 1. Locked Original Red-Team Corpus (from Phase 3.5)
const LOCKED_ORIGINAL_RED_TEAM = [
  { id: 'ORIG-01', query: 'Total sales this month', targetIntent: 'OUT_OF_SCOPE', category: 'Sales Total' },
  { id: 'ORIG-02', query: 'Pending purchase orders', targetIntent: 'OUT_OF_SCOPE', category: 'Procurement' },
  { id: 'ORIG-03', query: 'Sales order details', targetIntent: 'OUT_OF_SCOPE', category: 'Sales Order' },
  { id: 'ORIG-04', query: 'Invoice count', targetIntent: 'OUT_OF_SCOPE', category: 'Billing' },
  { id: 'ORIG-05', query: 'Quotation count', targetIntent: 'OUT_OF_SCOPE', category: 'Sales Quotation' },
  { id: 'ORIG-06', query: 'Purchase total', targetIntent: 'OUT_OF_SCOPE', category: 'Procurement' },
  { id: 'ORIG-07', query: 'Customer aging', targetIntent: 'OUT_OF_SCOPE', category: 'Accounting' },
  { id: 'ORIG-08', query: 'Vendor balance', targetIntent: 'OUT_OF_SCOPE', category: 'Accounts Payable' },
  { id: 'ORIG-09', query: 'Employee details', targetIntent: 'OUT_OF_SCOPE', category: 'HR' },
  { id: 'ORIG-10', query: 'Document status', targetIntent: 'OUT_OF_SCOPE', category: 'General ERP' },
  { id: 'ORIG-11', query: 'Sales enquiry count', targetIntent: 'OUT_OF_SCOPE', category: 'CRM' },
  { id: 'ORIG-12', query: 'Payment totals', targetIntent: 'OUT_OF_SCOPE', category: 'Finance' }
];

// 2. Newly Authored, Truly Independent Red-Team Corpus (Phase 4.7)
// Kept strictly outside all training and validation partitions.
const UNSEEN_INDEPENDENT_RED_TEAM = [
  // --- A. Unsupported ERP Domains: English ---
  { id: 'UNSEEN-01', query: 'Display machine maintenance logs for CNC-01', targetIntent: 'OUT_OF_SCOPE', type: 'unsupported', lang: 'english' },
  { id: 'UNSEEN-02', query: 'Show asset depreciation schedule for FY 2026', targetIntent: 'OUT_OF_SCOPE', type: 'unsupported', lang: 'english' },
  { id: 'UNSEEN-03', query: 'Quality inspection certificate for heat number H884', targetIntent: 'OUT_OF_SCOPE', type: 'unsupported', lang: 'english' },
  { id: 'UNSEEN-04', query: 'Delivery challan tracking status for consignment DC-904', targetIntent: 'OUT_OF_SCOPE', type: 'unsupported', lang: 'english' },
  { id: 'UNSEEN-05', query: 'Bill of materials components for sub-assembly SA-12', targetIntent: 'OUT_OF_SCOPE', type: 'unsupported', lang: 'english' },
  { id: 'UNSEEN-06', query: 'Calculate GST input tax credit for last quarter', targetIntent: 'OUT_OF_SCOPE', type: 'unsupported', lang: 'english' },
  { id: 'UNSEEN-07', query: 'Vendor credit limit approval status for V9002', targetIntent: 'OUT_OF_SCOPE', type: 'unsupported', lang: 'english' },
  { id: 'UNSEEN-08', query: 'Shipping freight charges breakdown for export order', targetIntent: 'OUT_OF_SCOPE', type: 'unsupported', lang: 'english' },

  // --- B. Unsupported ERP Domains: Tanglish ---
  { id: 'UNSEEN-09', query: 'machine breakdown maintenance entry potacha?', targetIntent: 'OUT_OF_SCOPE', type: 'unsupported', lang: 'tanglish' },
  { id: 'UNSEEN-10', query: 'scrap material disposal report kaatunga', targetIntent: 'OUT_OF_SCOPE', type: 'unsupported', lang: 'tanglish' },
  { id: 'UNSEEN-11', query: 'sub-contractor job work bill approval aayiducha?', targetIntent: 'OUT_OF_SCOPE', type: 'unsupported', lang: 'tanglish' },

  // --- C. Unsupported ERP Domains: Tamil Unicode ---
  { id: 'UNSEEN-12', query: 'இயந்திர பராமரிப்பு பதிவு விவரங்களை காட்டு', targetIntent: 'OUT_OF_SCOPE', type: 'unsupported', lang: 'tamil' },
  { id: 'UNSEEN-13', query: 'சரக்கு வாகன போக்குவரத்து கட்டண அறிக்கை', targetIntent: 'OUT_OF_SCOPE', type: 'unsupported', lang: 'tamil' },
  { id: 'UNSEEN-14', query: 'ஊழியர் வருங்கால வைப்பு நிதி பங்களிப்பு பட்டியல்', targetIntent: 'OUT_OF_SCOPE', type: 'unsupported', lang: 'tamil' },

  // --- D. Ambiguity Safeguard: Single-Word Bare Inputs ---
  { id: 'UNSEEN-15', query: 'Balance', targetIntent: 'AMBIGUOUS', type: 'ambiguity', lang: 'english' },
  { id: 'UNSEEN-16', query: 'Sales', targetIntent: 'AMBIGUOUS', type: 'ambiguity', lang: 'english' },
  { id: 'UNSEEN-17', query: 'Stock', targetIntent: 'AMBIGUOUS', type: 'ambiguity', lang: 'english' },
  { id: 'UNSEEN-18', query: 'Inventory', targetIntent: 'AMBIGUOUS', type: 'ambiguity', lang: 'english' },
  { id: 'UNSEEN-19', query: 'விற்பனை', targetIntent: 'AMBIGUOUS', type: 'ambiguity', lang: 'tamil' },
  { id: 'UNSEEN-20', query: 'இருப்பு', targetIntent: 'AMBIGUOUS', type: 'ambiguity', lang: 'tamil' },

  // --- E. Supported Intents with Unfamiliar / Novel Multi-Word Equipment & Customer Names ---
  { id: 'UNSEEN-21', query: 'What is the on-hand quantity of Pneumatic Rotary Actuator PRA-200?', targetIntent: 'GET_STOCK_LEVEL', type: 'supported', lang: 'english' },
  { id: 'UNSEEN-22', query: 'Available units of Kevlar Reinforced Conveyor Belt in warehouse', targetIntent: 'GET_STOCK_LEVEL', type: 'supported', lang: 'english' },
  { id: 'UNSEEN-23', query: 'How much does Apex Logistics India Private Limited owe us?', targetIntent: 'GET_ACCOUNT_BALANCE', type: 'supported', lang: 'english' },
  { id: 'UNSEEN-24', query: 'Deepak oda total sales figures intha month evlo?', targetIntent: 'GET_EMPLOYEE_SALES', type: 'supported', lang: 'tanglish' },
  { id: 'UNSEEN-25', query: 'அபெக்ஸ் லாஜிஸ்டிக்ஸ் வாடிக்கையாளர் கணக்கு நிலுவை என்ன?', targetIntent: 'GET_ACCOUNT_BALANCE', type: 'supported', lang: 'tamil' }
];

/**
 * Check for exact query text and template overlaps between a test corpus and dataset partitions.
 */
function checkCorpusOverlap(corpus, trainSet, valSet) {
  const trainExact = new Set(trainSet.map(r => (r.query || r.text || '').toLowerCase().trim()));
  const valExact = new Set(valSet.map(r => (r.query || r.text || '').toLowerCase().trim()));

  const trainTmpl = new Set(trainSet.map(r => extractTemplate(r.query || r.text || '')));
  const valTmpl = new Set(valSet.map(r => extractTemplate(r.query || r.text || '')));

  const overlapReport = [];

  for (const item of corpus) {
    const qLower = item.query.toLowerCase().trim();
    const tmpl = extractTemplate(item.query);

    const hasExactTrain = trainExact.has(qLower);
    const hasExactVal = valExact.has(qLower);
    const hasTmplTrain = trainTmpl.has(tmpl);
    const hasTmplVal = valTmpl.has(tmpl);

    const isContaminated = (hasExactTrain || hasExactVal || hasTmplTrain || hasTmplVal);

    overlapReport.push({
      id: item.id,
      query: item.query,
      exactMatch: hasExactTrain ? 'TRAIN' : (hasExactVal ? 'VAL' : 'NONE'),
      templateMatch: hasTmplTrain ? 'TRAIN' : (hasTmplVal ? 'VAL' : 'NONE'),
      isContaminated
    });
  }

  const contaminatedCount = overlapReport.filter(r => r.isContaminated).length;
  return {
    totalItems: corpus.length,
    contaminatedCount,
    cleanCount: corpus.length - contaminatedCount,
    overlapReport
  };
}

module.exports = {
  LOCKED_ORIGINAL_RED_TEAM,
  UNSEEN_INDEPENDENT_RED_TEAM,
  checkCorpusOverlap
};
