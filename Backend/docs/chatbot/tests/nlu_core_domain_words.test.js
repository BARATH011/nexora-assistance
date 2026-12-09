/**
 * NLU Core Domain Words Leakage Audit Test
 * 
 * Scans all JavaScript files in chatbot/nlu-core/ for domain-specific leakage words:
 * - customer
 * - vendor
 * - employee
 * - aging
 * - Nexora
 * - lakh
 * - crore
 * - ₹ (rupee symbol)
 * - C8604
 * 
 * Reports every occurrence as a KNOWN LEAK for future strangler phases.
 * Does NOT fail the build (exits with code 0).
 */

const fs = require('fs');
const path = require('path');

const NLU_CORE_DIR = path.resolve(__dirname, '../../../chatbot/nlu-core');

const DOMAIN_LEAK_WORDS = [
  'customer',
  'vendor',
  'employee',
  'aging',
  'Nexora',
  'lakh',
  'crore',
  '₹',
  'C8604'
];

function scanFileForLeaks(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split(/\r?\n/);
  const relativePath = path.relative(path.resolve(__dirname, '../../..'), filePath).replace(/\\/g, '/');
  const hits = [];

  lines.forEach((lineText, idx) => {
    const lineNum = idx + 1;
    for (const word of DOMAIN_LEAK_WORDS) {
      let isHit = false;
      if (word === '₹') {
        isHit = lineText.includes('₹');
      } else {
        const regex = new RegExp(`\\b${word}\\b`, 'i');
        isHit = regex.test(lineText);
      }

      if (isHit) {
        hits.push({
          file: relativePath,
          line: lineNum,
          word,
          code: lineText.trim()
        });
      }
    }
  });

  return hits;
}

function runAudit() {
  console.log('====================================================');
  console.log('    NLU CORE DOMAIN LEAKAGE AUDIT (KNOWN LEAKS)     ');
  console.log('====================================================\n');
  console.log(`Scanning directory: ${NLU_CORE_DIR}\n`);

  if (!fs.existsSync(NLU_CORE_DIR)) {
    console.error(`Error: Directory not found: ${NLU_CORE_DIR}`);
    process.exit(1);
  }

  const files = fs.readdirSync(NLU_CORE_DIR).filter(f => f.endsWith('.js'));
  const allHits = [];
  const hitsByWord = {};
  const hitsByFile = {};

  DOMAIN_LEAK_WORDS.forEach(w => { hitsByWord[w] = 0; });

  for (const file of files) {
    const fullPath = path.join(NLU_CORE_DIR, file);
    const hits = scanFileForLeaks(fullPath);
    hitsByFile[file] = hits.length;
    hits.forEach(h => {
      allHits.push(h);
      hitsByWord[h.word]++;
    });
  }

  console.log(`Found ${allHits.length} KNOWN LEAKS across ${files.length} files in chatbot/nlu-core/:\n`);

  // Print grouped by file
  for (const file of files) {
    const fileHits = allHits.filter(h => path.basename(h.file) === file);
    console.log(`📁 ${file} (${fileHits.length} hits):`);
    if (fileHits.length === 0) {
      console.log('   (clean - zero domain leakage)');
    } else {
      fileHits.forEach(h => {
        console.log(`   [KNOWN LEAK] Line ${h.line.toString().padStart(3, ' ')} [${h.word.padEnd(8, ' ')}]: ${h.code.slice(0, 100)}`);
      });
    }
    console.log('');
  }

  console.log('----------------------------------------------------');
  console.log('SUMMARY BY LEAK TOKEN:');
  console.log('----------------------------------------------------');
  for (const [w, count] of Object.entries(hitsByWord)) {
    console.log(`  • ${w.padEnd(10, ' ')}: ${count} hits`);
  }

  console.log('\n----------------------------------------------------');
  console.log('SUMMARY BY FILE:');
  console.log('----------------------------------------------------');
  for (const [f, count] of Object.entries(hitsByFile)) {
    console.log(`  • ${f.padEnd(28, ' ')}: ${count} hits`);
  }

  console.log('\n====================================================');
  console.log(` AUDIT COMPLETE: ${allHits.length} KNOWN LEAKS DOCUMENTED.`);
  console.log(' Build status: PASSED (Non-breaking inventory check).');
  console.log('====================================================\n');
}

if (require.main === module) {
  runAudit();
}

module.exports = { runAudit, scanFileForLeaks, DOMAIN_LEAK_WORDS };
