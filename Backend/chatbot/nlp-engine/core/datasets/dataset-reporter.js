/**
 * Dataset Quality and Red-Team Reporter
 * Phase 5.5.2 Implementation
 * 
 * Generates structured machine-readable and markdown reports on dataset quality,
 * query-family distributions, duplicate findings, split integrity, calibration,
 * and adversarial red-team resistance without exposing sensitive query text.
 */

'use strict';

/**
 * Generate a comprehensive dataset quality and evaluation report.
 * 
 * @param {object} params
 * @param {object} params.datasetMetadata
 * @param {object} [params.duplicates]
 * @param {object} [params.splitStats]
 * @param {object} [params.evaluationReport]
 * @returns {{ summaryJson: object, markdownReport: string }}
 */
function generateDatasetQualityReport(params) {
  const {
    datasetMetadata = {},
    duplicates = {},
    splitStats = {},
    evaluationReport = {}
  } = params || {};

  const domainId = datasetMetadata.domainId || 'unknown-domain';
  const datasetVersion = datasetMetadata.datasetVersion || '0.0.0';

  const summaryJson = {
    domainId,
    datasetVersion,
    recordCount: datasetMetadata.recordCount || 0,
    uniqueQueryFamilies: datasetMetadata.uniqueQueryFamilies || 0,
    uniqueTemplateFamilies: datasetMetadata.uniqueTemplateFamilies || 0,
    intentDistribution: datasetMetadata.intentDistribution || {},
    languageDistribution: datasetMetadata.languageDistribution || {},
    duplicates: duplicates.stats || {},
    split: {
      trainCount: splitStats.trainCount || 0,
      valCount: splitStats.valCount || 0,
      testCount: splitStats.testCount || 0,
      leakageCount: splitStats.leakageCount || 0,
      isReliableSplit: splitStats.isReliableSplit !== false,
      warnings: splitStats.warnings || []
    },
    evaluation: {
      accuracy: evaluationReport.accuracy || null,
      macroF1: evaluationReport.macroF1 || null,
      calibrationECE: evaluationReport.calibration?.calibratedECE || null,
      redTeamFPRate: evaluationReport.redTeam?.falsePositiveRate || null
    },
    generatedAt: new Date().toISOString()
  };

  const mdLines = [
    `# DATASET QUALITY AND EVALUATION REPORT: ${domainId.toUpperCase()} (v${datasetVersion})`,
    '',
    `**Domain ID**: \`${domainId}\`  `,
    `**Dataset Version**: \`${datasetVersion}\`  `,
    `**Generated At**: \`${summaryJson.generatedAt}\`  `,
    '',
    '## 1. Dataset Dimensions & Volume',
    `- **Total Records**: ${summaryJson.recordCount}`,
    `- **Unique Query Families**: ${summaryJson.uniqueQueryFamilies}`,
    `- **Unique Template Families**: ${summaryJson.uniqueTemplateFamilies}`,
    '',
    '## 2. Intent Distribution',
    '| Intent | Count | Percentage |',
    '|---|:---:|:---:|'
  ];

  const total = summaryJson.recordCount || 1;
  for (const [intent, count] of Object.entries(summaryJson.intentDistribution)) {
    const pct = ((count / total) * 100).toFixed(1);
    mdLines.push(`| \`${intent}\` | ${count} | ${pct}% |`);
  }

  mdLines.push('', '## 3. Language Breakdown', '| Language | Count | Percentage |', '|---|:---:|:---:|');
  for (const [lang, count] of Object.entries(summaryJson.languageDistribution)) {
    const pct = ((count / total) * 100).toFixed(1);
    mdLines.push(`| \`${lang}\` | ${count} | ${pct}% |`);
  }

  mdLines.push(
    '',
    '## 4. Duplicate & Leakage Findings',
    `- **Exact Duplicates**: ${summaryJson.duplicates.exactDuplicateCount || 0}`,
    `- **Normalized Duplicates**: ${summaryJson.duplicates.normalizedDuplicateCount || 0}`,
    `- **Template Duplicates**: ${summaryJson.duplicates.templateDuplicateCount || 0}`,
    `- **Cross-Language Families**: ${summaryJson.duplicates.crossLanguageFamilyCount || 0}`,
    `- **Near-Duplicate Pairs**: ${summaryJson.duplicates.nearDuplicateCount || 0}`,
    '',
    '## 5. Partition Grouped Split (Zero Leakage)',
    `- **Train Records**: ${summaryJson.split.trainCount}`,
    `- **Validation Records**: ${summaryJson.split.valCount}`,
    `- **Test Records**: ${summaryJson.split.testCount}`,
    `- **Cross-Partition Leakage Count**: ${summaryJson.split.leakageCount}`,
    `- **Reliable Statistical Balance**: ${summaryJson.split.isReliableSplit ? 'YES' : 'NO (Dataset too small or few families)'}`
  );

  if (summaryJson.split.warnings.length > 0) {
    mdLines.push('', '### Split Warnings:');
    for (const w of summaryJson.split.warnings) {
      mdLines.push(`- ⚠️ ${w}`);
    }
  }

  if (evaluationReport.accuracy !== undefined) {
    mdLines.push(
      '',
      '## 6. Evaluation & Calibration Performance',
      `- **Accuracy**: ${(evaluationReport.accuracy * 100).toFixed(2)}%`,
      `- **Macro Precision**: ${(evaluationReport.macroPrecision * 100).toFixed(2)}%`,
      `- **Macro Recall**: ${(evaluationReport.macroRecall * 100).toFixed(2)}%`,
      `- **Macro F1-Score**: ${(evaluationReport.macroF1 * 100).toFixed(2)}%`,
      `- **Calibrated ECE**: ${evaluationReport.calibration?.ecePercentage || 0}%`,
      `- **Optimal Temperature (T*)**: ${evaluationReport.calibration?.temperature || 1.0}`
    );
  }

  if (evaluationReport.redTeam) {
    mdLines.push(
      '',
      '## 7. Red-Team Adversarial Resistance',
      `- **Unsupported Queries Tested**: ${evaluationReport.redTeam.totalRedTeamQueries}`,
      `- **False Positive Count**: ${evaluationReport.redTeam.falsePositiveCount}`,
      `- **False Positive Rate**: ${(evaluationReport.redTeam.falsePositiveRate * 100).toFixed(2)}%`,
      `- **Pass Boundary ($\le 5\%$)**: ${evaluationReport.redTeam.passedResistance ? 'PASSED' : 'FAILED'}`
    );
  }

  return {
    summaryJson,
    markdownReport: mdLines.join('\n')
  };
}

module.exports = {
  generateDatasetQualityReport
};

