/**
 * Phase 5.5.12 Semantic Operation Boundary Test Suite
 * Distinguishing Supported ERP Operations from Lexically Overlapping Unsupported Operations
 */

'use strict';

const assert = require('assert');
const path = require('path');
const {
  EfsClassifierAdapter,
  preprocessTextForClassifier
} = require('../index');

let passedTests = 0;
let totalTests = 0;

function runTest(description, testFn) {
  totalTests++;
  try {
    testFn();
    passedTests++;
    console.log(`  ✓ ${description}`);
  } catch (err) {
    console.error(`  ✗ ${description}`);
    console.error(`    ${err.message}`);
    throw err;
  }
}

console.log('======================================================');
console.log('  STARTING PHASE 5.5.12 SEMANTIC BOUNDARY TESTS');
console.log('======================================================');

const candidateModelPath = path.resolve(__dirname, '../models/experimental/efs-erp/1.4.0-exp1/intent-model.json');
const adapter = new EfsClassifierAdapter({ modelPath: candidateModelPath });

const testCases = [
  // 1. Procurement GRN / Goods Receipt (10)
  { id: 'sem_grn_01', q: 'Verify goods receipt note GRN-9021 for warehouse shipment', lang: 'ENGLISH', cat: 'PROCUREMENT_GRN', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_grn_02', q: 'Show pending goods receipt notes for vendor Apex', lang: 'ENGLISH', cat: 'PROCUREMENT_GRN', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_grn_03', q: 'கிடங்கு சரக்கு வரவு ரசீது எண் ஜிஆர்என்-401 சரிபார்', lang: 'TAMIL_UNICODE', cat: 'PROCUREMENT_GRN', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_grn_04', q: 'வழங்குநர் சரக்கு வரவு குறிப்பு அறிக்கை காட்டு', lang: 'TAMIL_UNICODE', cat: 'PROCUREMENT_GRN', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_grn_05', q: 'purchase receipt grn details kaatunga', lang: 'TANGLISH', cat: 'PROCUREMENT_GRN', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_grn_06', q: 'vendor goods receipt note evlo pending irukku?', lang: 'TANGLISH', cat: 'PROCUREMENT_GRN', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_grn_07', q: 'check pannu GRN status for supplier delivery', lang: 'MIXED_TANGLISH_ENGLISH', cat: 'PROCUREMENT_GRN', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_grn_08', q: 'show pannunga goods receipt note details for treadmill parts', lang: 'MIXED_TANGLISH_ENGLISH', cat: 'PROCUREMENT_GRN', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_grn_09', q: 'டிரெட்மில் பாகங்களின் goods receipt நிலை என்ன?', lang: 'MIXED_TAMIL_ENGLISH', cat: 'PROCUREMENT_GRN', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_grn_10', q: 'சப்ளையர் டெலிவரி சரக்கு வரவு அறிக்கை கொடு', lang: 'MIXED_TAMIL_ENGLISH', cat: 'PROCUREMENT_GRN', expected: 'OUT_OF_SCOPE' },

  // 2. Sales Pipeline & Lost Deals (10)
  { id: 'sem_pipe_01', q: 'What is the weighted sales pipeline conversion rate for Q4?', lang: 'ENGLISH', cat: 'SALES_PIPELINE', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_pipe_02', q: 'Show list of closed lost enterprise sales deals this month', lang: 'ENGLISH', cat: 'SALES_PIPELINE', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_pipe_03', q: 'நடப்பு காலாண்டின் விற்பனை புனல் நிலவரம் என்ன?', lang: 'TAMIL_UNICODE', cat: 'SALES_PIPELINE', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_pipe_04', q: 'இழந்த விற்பனை ஒப்பந்தங்களின் பட்டியல் வேண்டும்', lang: 'TAMIL_UNICODE', cat: 'SALES_PIPELINE', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_pipe_05', q: 'sales pipeline funnel conversion kaatunga', lang: 'TANGLISH', cat: 'SALES_PIPELINE', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_pipe_06', q: 'lost deals evaluation report evlo irukku?', lang: 'TANGLISH', cat: 'SALES_PIPELINE', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_pipe_07', q: 'check pannu corporate sales pipeline stage', lang: 'MIXED_TANGLISH_ENGLISH', cat: 'SALES_PIPELINE', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_pipe_08', q: 'show pannunga sales conversion rate for gym equipments', lang: 'MIXED_TANGLISH_ENGLISH', cat: 'SALES_PIPELINE', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_pipe_09', q: 'இந்த மாத sales pipeline புனல் விவரம் கொடு', lang: 'MIXED_TAMIL_ENGLISH', cat: 'SALES_PIPELINE', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_pipe_10', q: 'கார்ப்பரேட் விற்பனை deals conversion என்ன?', lang: 'MIXED_TAMIL_ENGLISH', cat: 'SALES_PIPELINE', expected: 'OUT_OF_SCOPE' },

  // 3. Manufacturing BOM & Routing (10)
  { id: 'sem_bom_01', q: 'Display bill of materials BOM for motorized treadmill IC2021', lang: 'ENGLISH', cat: 'MANUFACTURING_BOM', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_bom_02', q: 'Show production routing steps and assembly work order', lang: 'ENGLISH', cat: 'MANUFACTURING_BOM', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_bom_03', q: 'மோட்டார் பொருத்தப்பட்ட ட்ரெட்மில் தயாரிப்பு பாகங்கள் பட்டியல் காட்டு', lang: 'TAMIL_UNICODE', cat: 'MANUFACTURING_BOM', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_bom_04', q: 'உற்பத்தி பணி ஆணை விவர அறிக்கை கொடு', lang: 'TAMIL_UNICODE', cat: 'MANUFACTURING_BOM', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_bom_05', q: 'treadmill production work order kaatunga', lang: 'TANGLISH', cat: 'MANUFACTURING_BOM', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_bom_06', q: 'bill of materials list kudu spin bike ku', lang: 'TANGLISH', cat: 'MANUFACTURING_BOM', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_bom_07', q: 'show pannunga BOM bill of materials for treadmill', lang: 'MIXED_TANGLISH_ENGLISH', cat: 'MANUFACTURING_BOM', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_bom_08', q: 'check pannu assembly production order routing', lang: 'MIXED_TANGLISH_ENGLISH', cat: 'MANUFACTURING_BOM', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_bom_09', q: 'டிரெட்மில் தயாரிப்பு BOM விவரம் என்ன?', lang: 'MIXED_TAMIL_ENGLISH', cat: 'MANUFACTURING_BOM', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_bom_10', q: 'உற்பத்தி work order நிலை என்ன?', lang: 'MIXED_TAMIL_ENGLISH', cat: 'MANUFACTURING_BOM', expected: 'OUT_OF_SCOPE' },

  // 4. HR Leave & Attendance (10)
  { id: 'sem_hr_01', q: 'Check employee leave balance and PTO status for Priya', lang: 'ENGLISH', cat: 'HR_LEAVE', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_hr_02', q: 'Show employee monthly payroll attendance sheet', lang: 'ENGLISH', cat: 'HR_LEAVE', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_hr_03', q: 'பிரியாவின் விடுப்பு இருப்பு நிலவரம் என்ன?', lang: 'TAMIL_UNICODE', cat: 'HR_LEAVE', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_hr_04', q: 'ஊழியர் மாத சம்பள வருகை பதிவு அறிக்கை காட்டு', lang: 'TAMIL_UNICODE', cat: 'HR_LEAVE', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_hr_05', q: 'Arun oda leave balance evlo irukku?', lang: 'TANGLISH', cat: 'HR_LEAVE', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_hr_06', q: 'staff attendance and salary details kudu', lang: 'TANGLISH', cat: 'HR_LEAVE', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_hr_07', q: 'check pannu Priya oda annual leave balance', lang: 'MIXED_TANGLISH_ENGLISH', cat: 'HR_LEAVE', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_hr_08', q: 'show pannunga employee attendance register', lang: 'MIXED_TANGLISH_ENGLISH', cat: 'HR_LEAVE', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_hr_09', q: 'பணியாளர் அருணின் leave balance விவரம் கொடு', lang: 'MIXED_TAMIL_ENGLISH', cat: 'HR_LEAVE', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_hr_10', q: 'ஊழியர் salary payroll அறிக்கை கொடு', lang: 'MIXED_TAMIL_ENGLISH', cat: 'HR_LEAVE', expected: 'OUT_OF_SCOPE' },

  // 5. Neighboring Unsupported Operations (5)
  { id: 'sem_oth_01', q: 'Show fixed asset depreciation schedule for fitness machinery', lang: 'ENGLISH', cat: 'NEIGHBORING_UNSUPPORTED', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_oth_02', q: 'உடற்பயிற்சி இயந்திரங்களின் தேய்மான கணக்கு விவரம் காட்டு', lang: 'TAMIL_UNICODE', cat: 'NEIGHBORING_UNSUPPORTED', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_oth_03', q: 'machinery maintenance schedule report kaatunga', lang: 'TANGLISH', cat: 'NEIGHBORING_UNSUPPORTED', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_oth_04', q: 'quality inspection testing pass rate check pannu', lang: 'MIXED_TANGLISH_ENGLISH', cat: 'NEIGHBORING_UNSUPPORTED', expected: 'OUT_OF_SCOPE' },
  { id: 'sem_oth_05', q: 'கிடங்கு shift schedule பட்டியல் என்ன?', lang: 'MIXED_TAMIL_ENGLISH', cat: 'NEIGHBORING_UNSUPPORTED', expected: 'OUT_OF_SCOPE' },

  // 6. Legitimate Supported Queries (15)
  { id: 'sem_sup_bal_01', q: 'Show current outstanding balance for customer C8604', lang: 'ENGLISH', cat: 'LEGIT_BALANCE', expected: 'GET_ACCOUNT_BALANCE' },
  { id: 'sem_sup_bal_02', q: 'வாடிக்கையாளர் சி8604 கணக்கின் நடப்பு நிலுவை விவரம் காட்டு', lang: 'TAMIL_UNICODE', cat: 'LEGIT_BALANCE', expected: 'GET_ACCOUNT_BALANCE' },
  { id: 'sem_sup_bal_03', q: 'C8604 oda balance evlo?', lang: 'TANGLISH', cat: 'LEGIT_BALANCE', expected: 'GET_ACCOUNT_BALANCE' },
  { id: 'sem_sup_bal_04', q: 'show pannunga customer C8604 outstanding dues', lang: 'MIXED_TANGLISH_ENGLISH', cat: 'LEGIT_BALANCE', expected: 'GET_ACCOUNT_BALANCE' },
  { id: 'sem_sup_bal_05', q: 'Skale Fitness நிறுவனத்தின் நிலுவை விவரம் என்ன?', lang: 'MIXED_TAMIL_ENGLISH', cat: 'LEGIT_BALANCE', expected: 'GET_ACCOUNT_BALANCE' },

  { id: 'sem_sup_sal_01', q: 'Total sales turnover achieved by Arun this month', lang: 'ENGLISH', cat: 'LEGIT_SALES', expected: 'GET_EMPLOYEE_SALES' },
  { id: 'sem_sup_sal_02', q: 'வினோத்தின் விற்பனை சாதனை எவ்வளவு?', lang: 'TAMIL_UNICODE', cat: 'LEGIT_SALES', expected: 'GET_EMPLOYEE_SALES' },
  { id: 'sem_sup_sal_03', q: 'Vinoth oda sales evlo?', lang: 'TANGLISH', cat: 'LEGIT_SALES', expected: 'GET_EMPLOYEE_SALES' },
  { id: 'sem_sup_sal_04', q: 'show pannunga Priya oda monthly sales performance', lang: 'MIXED_TANGLISH_ENGLISH', cat: 'LEGIT_SALES', expected: 'GET_EMPLOYEE_SALES' },
  { id: 'sem_sup_sal_05', q: 'அருணின் இந்த மாத விற்பனை சாதனை காட்டு', lang: 'MIXED_TAMIL_ENGLISH', cat: 'LEGIT_SALES', expected: 'GET_EMPLOYEE_SALES' },

  { id: 'sem_sup_stk_01', q: 'Available physical warehouse stock for motorized treadmill IC2021', lang: 'ENGLISH', cat: 'LEGIT_STOCK', expected: 'GET_STOCK_LEVEL' },
  { id: 'sem_sup_stk_02', q: 'முதன்மை கிடங்கில் மோட்டார் பொருத்தப்பட்ட ட்ரெட்மில் சரக்கு இருப்பு எவ்வளவு?', lang: 'TAMIL_UNICODE', cat: 'LEGIT_STOCK', expected: 'GET_STOCK_LEVEL' },
  { id: 'sem_sup_stk_03', q: 'Treadmill IC2021 warehouse stock evlo?', lang: 'TANGLISH', cat: 'LEGIT_STOCK', expected: 'GET_STOCK_LEVEL' },
  { id: 'sem_sup_stk_04', q: 'show pannunga rubber dumbbell available warehouse stock', lang: 'MIXED_TANGLISH_ENGLISH', cat: 'LEGIT_STOCK', expected: 'GET_STOCK_LEVEL' },
  { id: 'sem_sup_stk_05', q: 'டிரெட்மில் IC2021 stock அளவு எவ்வளவு?', lang: 'MIXED_TAMIL_ENGLISH', cat: 'LEGIT_STOCK', expected: 'GET_STOCK_LEVEL' }
];

testCases.forEach((tc, idx) => {
  runTest(`${idx + 1}. [${tc.cat}] ${tc.id} (${tc.lang}) expected ${tc.expected}`, () => {
    const prep = preprocessTextForClassifier(tc.q);
    const pred = adapter.predict(prep, { originalQuery: tc.q });
    const actualIntent = pred.intent === 'AMBIGUOUS' ? 'OUT_OF_SCOPE' : pred.intent;
    assert.strictEqual(actualIntent, tc.expected, `Expected ${tc.expected} for "${tc.q}", got ${actualIntent}`);
  });
});

console.log('\n======================================================');
console.log(`  PHASE 5.5.12 SEMANTIC BOUNDARY TESTS FINISHED`);
console.log(`  PASSED: ${passedTests} / ${totalTests} (100.0%)`);
console.log('======================================================');

