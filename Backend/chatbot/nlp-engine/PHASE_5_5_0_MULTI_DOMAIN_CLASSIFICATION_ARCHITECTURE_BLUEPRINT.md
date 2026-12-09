# PHASE 5.5.0 — MULTI-DOMAIN INTENT CLASSIFICATION ARCHITECTURE BLUEPRINT

**Blueprint Version**: 1.0.0  
**Status**: APPROVED / ARCHITECTURE BLUEPRINT ONLY (Read-Only Audit)  
**Author**: Antigravity NLP Architecture Team  
**Target Subsystem**: `efs-backend/chatbot/nlp-engine/`  
**Decision**: **PASS**  

---

## 1. Executive Summary

Phases 5.4.0 through 5.4.4 successfully established a reusable domain-pack architecture, verified runtime domain isolation, and extracted EFS-specific entity and slot schemas. However, Phase 5.4.4 identified a critical architectural asymmetry in the classification tier:

- **EFS Nexora ERP** runs on a trained, calibrated multinomial logistic regression model (`models/intent-model.json`, 4 classes, 3,500 TF-IDF features).
- **Sample Retail POS** runs exclusively on a declarative test fixture using a deterministic rule-based keyword fallback. No trained model file exists on disk for Retail POS.
- The existing training pipeline (`training/trainer.js`) is hardcoded to flat EFS dataset files (`account-balance.jsonl`, `employee-sales.jsonl`, `stock-level.jsonl`, `out-of-scope.jsonl`) and outputs to a single hardcoded model path.
- The confidence manager (`core/confidence-manager.js`) contains hardcoded EFS accounting and fitness equipment disambiguation heuristics.

This blueprint designs a **reusable, domain-aware intent classification and training framework** that allows any registered domain pack to specify, train, calibrate, evaluate, and load an independent machine-learning classifier without modifying generic engine components, while preserving 100% backward compatibility for the existing EFS production classifier.

```
+---------------------------------------------------------------------------------------------------+
|                         REUSABLE MULTI-DOMAIN CLASSIFICATION ARCHITECTURE                         |
+---------------------------------------------------------------------------------------------------+

   +-----------------------------+                  +-----------------------------+
   |   Domain Pack: efs-erp      |                  |   Domain Pack: retail-pos   |
   |   - modelArtifact metadata  |                  |   - modelArtifact metadata  |
   |   - 4 EFS Intent Classes    |                  |   - 6 Retail Intent Classes |
   +-----------------------------+                  +-----------------------------+
                  |                                                |
                  v                                                v
   +------------------------------------------------------------------------------+
   |                        DOMAIN MODEL REGISTRY (Tier A)                        |
   |   - Request-Scoped Cached Model Lookup by (domainId, modelVersion)           |
   |   - Artifact Integrity Checksum Verification                                 |
   |   - Safe Fallback Policy (DECLARATIVE_FALLBACK vs ERROR)                     |
   +------------------------------------------------------------------------------+
                  |                                                |
                  v                                                v
   +-----------------------------+                  +-----------------------------+
   | EFS IntentClassifier (ML)   |                  | Retail Classifier (Hybrid)  |
   | - Softmax Logistic Reg      |                  | - If trained model exists:  |
   | - TF-IDF (3500 features)    |                  |   Independent ML Classifier |
   | - Temperature T = 0.30      |                  | - If model absent on disk:  |
   | - EFS Domain Model Cache    |                  |   Declarative Rule Fallback |
   +-----------------------------+                  +-----------------------------+
                  \                                                /
                   v                                              v
   +------------------------------------------------------------------------------+
   |                   DOMAIN-AWARE CONFIDENCE MANAGER (Tier A)                   |
   |   - Domain-specific Ambiguity Margin Evaluation                              |
   |   - Domain Guardwords & Single-Word Keyword Protection                       |
   |   - Strict Intent Boundary Guard: Foreign Predictions -> OUT_OF_SCOPE       |
   +------------------------------------------------------------------------------+
```

---

## 2. Existing Classifier Architecture

An audit of the current classification engine (`core/intent-classifier.js`, `core/feature-extractor.js`, `core/confidence-manager.js`, and `training/`) reveals the following architectural characteristics:

### 2.1 Feature Extraction Algorithm
- **Class**: `FeatureExtractor` (`core/feature-extractor.js`).
- **N-Grams**:
  - Word unigrams with protected entity placeholder canonicalization (`w:__entity__` or `w:<token>`).
  - Word bigrams (`bi:<w1>_<w2>`).
  - Character n-grams: Length 3 to 5 for Latin text, Length 2 to 5 for Tamil Unicode text (`c3:...`, `c4:...`, `c5:...`).
- **Semantic Lexical Anchors**: Integrates `dictionaries/tamil-lexicon.json` to generate semantic anchor tokens (`sem:<concept>`) for Tamil root words and multi-word phrases.
- **Weighting**:
  - Sublinear term frequency: $TF_{sub} = 1 + \ln(TF)$ (for $TF > 0$).
  - Smooth inverse document frequency: $IDF = \ln\left(\frac{1 + N}{1 + DF}\right) + 1.0$.
  - L2 vector normalization: Unit-norm Euclidean length ($\|v\|_2 = 1.0$).
- **Capacity**: Maximum features capped at 3,500; minimum document frequency ($minDf$) set to 1.

### 2.2 Classification Algorithm
- **Class**: `IntentClassifier` (`core/intent-classifier.js`).
- **Model Family**: Multinomial Logistic Regression with Softmax activation.
- **Formulation**:
  $$P(y = k \mid x) = \frac{\exp(z_k / T)}{\sum_{j=1}^{K} \exp(z_j / T)}, \quad z_k = b_k + \sum_{d=1}^{D} W_{kd} \cdot x_d$$
- **Training Algorithm**: Mini-batch Stochastic Gradient Descent (SGD) with step learning-rate decay ($lr = lr_0 \cdot (1 - \text{epoch}/\text{epochs})$), cross-entropy loss, and L2 weight decay.
- **Temperature Scaling ($T$)**: Calibration factor applied to logits during post-training validation to minimize Negative Log-Likelihood (NLL) without altering decision rank order.

### 2.3 Confidence & Ambiguity Management
- **Class**: `evaluateConfidence` (`core/confidence-manager.js`).
- **Thresholds**: High confidence $\ge 0.65$; Ambiguity margin $\le 0.15$ with top score $< 0.85$; Out-of-scope $< 0.45$.
- **Disambiguation Logic**: Inspects margin between 1st and 2nd predictions, checks single bare tokens against ERP vocabularies, and traps specific out-of-scope business queries (e.g. balance sheet, stock movement, vendor balance).

---

## 3. Generic versus EFS-Specific Component Inventory

| Component | File Path | Scope | Notes |
|---|---|---|---|
| **Softmax Linear Classifier** | `core/intent-classifier.js` | **Fully Generic** | Pure mathematical logistic regression and SGD. No domain-specific keywords or logic. |
| **TF-IDF Vectorizer** | `core/feature-extractor.js` | **Partially Generic** | Core n-gram and TF-IDF logic is generic. However, it directly requires `dictionaries/tamil-lexicon.json` for semantic anchors. |
| **Statistical Calibrator** | `training/calibrator.js` | **Fully Generic** | Golden section search minimizing NLL; Brier score; ECE calculation across confidence bins. |
| **Clustered Splitter** | `training/dataset-splitter.js` | **Partially Generic** | Mulberry32 RNG and transitive clustering are generic; template extraction hardcodes EFS person names (`vinoth`, `arun`) and EFS date phrases. |
| **Confidence Manager** | `core/confidence-manager.js` | **EFS-Coupled** | Core margin logic is generic, but lines 60–120 hardcode EFS keywords (`balance`, `sales`, `stock`, `treadmill`, `dumbbell`, `சரக்கு`, `நிலுவை`). |
| **Training Script** | `training/trainer.js` | **EFS-Coupled** | Hardcodes paths to 4 EFS JSONL dataset files and outputs exclusively to `models/intent-model.json`. |
| **Evaluation Script** | `training/evaluator.js` | **EFS-Coupled** | Hardcodes evaluation against EFS red-team audit queries and 4 EFS classes. |
| **Model Weights** | `models/intent-model.json` | **Domain-Specific (EFS)** | Weights ($4 \times 3500$) and vocabulary trained exclusively on EFS fitness ERP data. |

---

## 4. EFS Model Assessment

Inspection of `models/intent-model.json` confirms:
- **Model Version**: `1.1.0`
- **Trained Date**: `2026-10-30T11:01:51.650Z`
- **Supported Classes** ($K=4$):
  1. `GET_ACCOUNT_BALANCE`
  2. `GET_EMPLOYEE_SALES`
  3. `GET_STOCK_LEVEL`
  4. `OUT_OF_SCOPE`
- **Vocabulary Size**: 3,500 features (Word unigrams, bigrams, Latin 3-5 char n-grams, Tamil 2-5 char n-grams, semantic anchors).
- **Optimal Temperature ($T^*$)**: `0.30` (calibrated on held-out EFS validation set).
- **Dataset Checksum**: `8f4b5213f30e0da637fff645ae51c9a59299a427ac2fa4755b5ef649d27ae17c`
- **Weights Matrix**: $4 \times 3500$ 64-bit floating point array; Biases: 4-element array.
- **Accidental Cross-Loading Protection**: The model artifact specifies its classes in metadata. When loaded by a domain registry verifying against `retail-pos`, class mismatch rejection strictly blocks it from serving Retail requests.

---

## 5. Retail Fallback Assessment

Inspection of `index.js` (lines 330–375) confirms:
- **Classification Mechanism**: Deterministic rule-based keyword resolution against `SAMPLE_RETAIL_PACK.intents`.
- **Supported Retail Classes**:
  1. `CHECK_PRICE` (matched via `price`, `cost`, `rate`, `how much is`, `check price`)
  2. `GET_CUSTOMER_LOYALTY` (matched via `loyalty`, `points`, `reward`, `club member`, `member points`)
  3. `CHECK_INVENTORY` (matched via `stock`, `inventory`, `availability`, `on shelf`, `quantity available`)
  4. `GET_STORE_SALES` (matched via `store sales`, `register sales`, `counter sales`, `outlet sales`)
  5. `GET_CUSTOMER_ORDER` (matched via `order`, `receipt`, `pickup order`)
  6. `OUT_OF_SCOPE` (default for queries matching no declared retail intents)
- **Known Limitations of Rule Fallback**:
  - Does not generalize to out-of-vocabulary synonyms or complex syntactic paraphrases.
  - Does not compute continuous probability distributions or genuine statistical confidence.
  - Tamil and Tanglish coverage is limited to explicit substring matches in declared keywords.
- **Required for Independent Retail Model**:
  - Minimum of 100 labeled query examples per intent class across 5 languages (English, Tamil Unicode, Tanglish, Mixed Tamil-English, Mixed Tanglish-English).
  - Query-family clustered Train (70%) / Validation (15%) / Test (15%) partitions with zero template leakage.

---

## 6. Domain-Aware Classifier Contract

To eliminate hardcoded EFS dependencies, Phase 5.5.1 must establish a formal `ClassifierContract`:

```javascript
/**
 * Standard Classifier Interface Specification
 */
class IDomainClassifier {
  /**
   * Domain identifier this classifier is bound to
   * @type {string}
   */
  domainId;

  /**
   * Version of the trained model artifact
   * @type {string}
   */
  modelVersion;

  /**
   * Supported intent classes (e.g. ['CHECK_PRICE', 'GET_CUSTOMER_LOYALTY', 'OUT_OF_SCOPE'])
   * @type {string[]}
   */
  classes;

  /**
   * Predict intent and probabilities for normalized text
   * @param {string} normalizedText 
   * @param {object} [context] 
   * @returns {{
   *   topIntent: string,
   *   confidence: number,
   *   rawConfidence: number,
   *   calibratedConfidence: number,
   *   classProbabilities: Array<{ intent: string, score: number }>,
   *   temperature: number,
   *   isFallback: boolean
   * }}
   */
  predict(normalizedText, context = {});
}
```

### Classifier Implementation Types
1. `TrainedLogisticClassifier`: Consumes serialized weights, biases, and `FeatureExtractor` vocabulary.
2. `DeclarativeRuleFallbackClassifier`: Bounded deterministic keyword matcher used when no compiled model file exists on disk for a domain fixture.

---

## 7. Model Registry Architecture

A dedicated `DomainModelRegistry` must manage classifier instances:

```
+----------------------------------------------------------------------------------+
|                            DOMAIN MODEL REGISTRY                                 |
+----------------------------------------------------------------------------------+
|  Internal Cache: Map<"domainId:modelVersion", IDomainClassifier>                |
|                                                                                  |
|  Methods:                                                                        |
|  + getClassifier(domainPack: DomainPackDefinition): IDomainClassifier            |
|  + loadModelArtifact(domainPack: DomainPackDefinition): IDomainClassifier        |
|  + registerModel(domainId: string, classifier: IDomainClassifier): void          |
|  + clearCache(): void                                                            |
+----------------------------------------------------------------------------------+
```

### Registry Enforcement Rules:
1. **Class Integrity**: Declared `domainPack.modelArtifact.classes` must match the artifact's actual `classes` array identically.
2. **Domain Matching**: A model trained with `domainId: 'efs-erp'` can never be cached or returned for `domainId: 'retail-pos'`.
3. **Immutability**: Cached classifier instances are initialized once and never mutated during inference turns.
4. **Graceful Fallback**: If `domainPack.modelArtifact.path` is absent or does not exist on disk:
   - If `domainPack.fallbackPolicy === 'RULE_BASED'`: Instantiates a `DeclarativeRuleFallbackClassifier`.
   - If `domainPack.fallbackPolicy === 'FAIL_CLOSED'`: Throws `ERR_DOMAIN_MODEL_MISSING`.

---

## 8. Dataset Format & Schema

To prevent cross-domain dataset contamination, training data must move from a flat directory to domain-namespaced directories:

```
datasets/domains/
├── efs-erp/
│   ├── account-balance.jsonl
│   ├── employee-sales.jsonl
│   ├── stock-level.jsonl
│   └── out-of-scope.jsonl
└── retail-pos/
    ├── check-price.jsonl
    ├── customer-loyalty.jsonl
    ├── check-inventory.jsonl
    ├── store-sales.jsonl
    ├── customer-order.jsonl
    └── out-of-scope.jsonl
```

### JSONL Record Specification
```json
{
  "id": "ret_cp_en_001",
  "domainId": "retail-pos",
  "query": "What is the price of barcode SKU-100234?",
  "language": "ENGLISH",
  "intent": "CHECK_PRICE",
  "entities": [
    { "entityType": "BARCODE", "value": "SKU-100234", "start": 32, "end": 42 }
  ],
  "provenance": {
    "source": "RETAIL_SYNTHETIC_GENERATOR",
    "verified": true,
    "version": "1.0.0"
  }
}
```

---

## 9. Leakage-Resistant Dataset Splitting

The clustered splitter must be generalized to accept domain-specific entities for template extraction:

1. **Entity Masking Parameterization**:
   Instead of hardcoding EFS person names, `extractTemplate(query, domainPack)` inspects `domainPack.entityTypes` to mask domain codes (e.g. `SKU-\d+`, `LOY-\d+`) and generic nouns.
2. **Three-Way Partitioning**:
   - **Train (~70%)**: Model weights and biases optimization.
   - **Validation (~15%)**: Temperature scaling calibration ($T^*$) and early stopping.
   - **Test (~15%)**: Untouched held-out locked evaluation.
3. **Zero Template Leakage**:
   All variations of a query template (e.g. "What is price of \<BARCODE\> in \<STORE\>?") are locked into the same split partition.

---

## 10. Training and Evaluation Strategy

```
+----------------------------------------------------------------------------------+
|                            DOMAIN TRAINING PIPELINE                              |
+----------------------------------------------------------------------------------+
  1. Load Dataset: datasets/domains/<domainId>/*.jsonl
  2. Validate Records: verify domainId, intent in domainPack.intents, language in pack
  3. Compute Dataset SHA-256 Checksum
  4. Query-Family Clustered Split (Train 70% / Val 15% / Test 15%)
  5. Preprocess Train Partition via Multilingual Normalizer
  6. Fit FeatureExtractor Vocabulary (Max 3,500 features, Min DF = 1)
  7. Train Softmax Classifier (SGD, lr=0.35, epochs=70-85, L2 reg=0.0003)
  8. Calibrate on Validation Partition (Golden Section Search on NLL -> T*)
  9. Evaluate on Held-Out Test Partition (Accuracy, Macro-F1, Brier, ECE)
 10. Evaluate on Locked Red-Team Queries (False Positive Resistance)
 11. Serialize Model to domain-packs/<domainId>/models/intent-model.json
```

### Evaluation Metric Requirements:
- **Macro-F1 Score**: Harmonic mean of Precision and Recall averaged across all domain intent classes.
- **Per-Language Accuracy**: Measured independently for English, Tamil, Tanglish, and Mixed.
- **Expected Calibration Error (ECE)**: Difference between predicted confidence and observed accuracy across 10 confidence bins ($\le 10\%$).
- **False Positive Rate**: Measured against out-of-scope and cross-domain red-team queries ($\le 5\%$).

---

## 11. Domain-Aware Confidence & Disambiguation

The confidence manager (`core/confidence-manager.js`) must be refactored into a domain-neutral evaluator parameterized by `domainPack`:

```javascript
function evaluateConfidence(prediction, originalQuery, domainPack) {
  // 1. Universal Statistical Margin & Confidence Checks (Domain-Neutral)
  // ...
  
  // 2. Domain-Specific Bare Keyword Protection
  // Reads domainPack.genericGuardWords instead of hardcoded EFS keywords
  const guardWords = domainPack.genericGuardWords?.[lang] || [];
  if (cleanTokens.length <= 1 && guardWords.includes(bareToken)) {
    return { status: 'AMBIGUOUS', intent: 'AMBIGUOUS', needsClarification: true };
  }

  // 3. Domain Intent Boundary Enforcement
  // Strictly verifies that topIntent belongs to domainPack.intents
  if (!domainPack.intents[topIntent]) {
    return { status: 'OUT_OF_SCOPE', intent: 'OUT_OF_SCOPE', confidence: 0.90 };
  }
}
```

---

## 12. Security and Domain Isolation Invariants

1. **No Cross-Domain Model Loading**: `DomainModelRegistry` must reject any request where `modelArtifact.domainId !== requestedDomainId`.
2. **Cryptographic Checksum Verification**: Every serialized model stores `datasetChecksum`. At load time, if checksum verification fails, the model is rejected.
3. **Fail-Closed on Tampered Weights**: If an artifact has incorrect dimensions ($K \ne \text{classes.length}$ or $D \ne \text{vocab.size}$), `fromJSON` throws `ERR_INVALID_MODEL_WEIGHTS`.
4. **Zero Production DB / SQL Execution**: Classifier training and inference operate 100% in-process with zero network access, zero database access, and zero SQL generation.
5. **Entity Security Invariant**: Entities extracted during classification preprocessing remain strictly `resolutionStatus: "UNRESOLVED"`, `resolvedId: null`, and `candidateMatches: []`.

---

## 13. Backward Compatibility Preservation

To guarantee zero breakage of the existing 928 tests:
- `models/intent-model.json` remains untouched at its existing path.
- `EFS_DOMAIN_PACK` continues to point to `models/intent-model.json` as its primary model artifact.
- `getClassifier()` in `index.js` retains its lazy-loaded singleton caching behavior when called without domain arguments.
- Existing thresholds ($0.65$, $0.15$, $0.45$) remain the defaults when domain-specific thresholds are not configured.
- All 24 historical public exports and all 18 `processQuery()` return properties remain unchanged.

---

## 14. File-Level Implementation Roadmap

The multi-domain classification capability will be phased across 5 controlled iterations:

```
+-----------------------------------------------------------------------------------+
|                        PHASE 5.5 IMPLEMENTATION ROADMAP                           |
+-----------------------------------------------------------------------------------+

  Phase 5.5.1: Classifier Interface, Contract, and DomainModelRegistry
               ├── core/classifier/classifier-contract.js
               ├── core/classifier/model-registry.js
               └── core/classifier/rule-fallback-classifier.js

  Phase 5.5.2: Parameterized Feature Extractor & Domain Confidence Manager
               ├── core/feature-extractor.js (parameterize lexicon)
               └── core/confidence-manager.js (parameterize guardwords)

  Phase 5.5.3: Domain Dataset Tooling & Dataset Splitter Abstraction
               ├── datasets/domains/efs-erp/*.jsonl (reorganized)
               ├── datasets/domains/retail-pos/*.jsonl (initial corpus)
               ├── training/dataset-validator.js
               └── training/dataset-splitter.js (parameterize template masking)

  Phase 5.5.4: Reusable Domain Trainer & Retail Classifier Model Training
               ├── training/trainer.js (CLI --domain=<id>)
               ├── training/evaluator.js (CLI --domain=<id>)
               └── domain-packs/fixtures/sample-retail-pack.js (attach trained model)

  Phase 5.5.5: Independent Security, Calibration, and Multi-Domain Audit
               └── tests/phase555-multi-domain-classifier-audit.test.js
```

---

## 15. Risks and Limitations

1. **Retail Training Data Scarcity**: Currently, no real-world retail POS queries exist in the repository. Synthetic queries must be generated with diverse multilingual phrasing to avoid overfitting.
2. **Tamil Lexicon Domain Couplings**: `dictionaries/tamil-lexicon.json` contains some accounting concepts (`நிலுவை`, `இருப்பு`). Domain packs should be allowed to supply supplemental domain-specific lexicons.
3. **In-Memory Model Footprint**: Loading multiple domain models simultaneously into memory increases heap usage. With $K=6$ and $D=3500$, each model consumes $\approx 250$ KB, so memory pressure remains negligible for up to 50 concurrent domains ($\approx 12.5$ MB).

---

## 16. Actual Files Inspected

- `efs-backend/chatbot/nlp-engine/core/feature-extractor.js`
- `efs-backend/chatbot/nlp-engine/core/intent-classifier.js`
- `efs-backend/chatbot/nlp-engine/core/confidence-manager.js`
- `efs-backend/chatbot/nlp-engine/training/trainer.js`
- `efs-backend/chatbot/nlp-engine/training/evaluator.js`
- `efs-backend/chatbot/nlp-engine/training/dataset-splitter.js`
- `efs-backend/chatbot/nlp-engine/training/calibrator.js`
- `efs-backend/chatbot/nlp-engine/models/intent-model.json`
- `efs-backend/chatbot/nlp-engine/datasets/intents/account-balance.jsonl`
- `efs-backend/chatbot/nlp-engine/datasets/intents/employee-sales.jsonl`
- `efs-backend/chatbot/nlp-engine/datasets/intents/stock-level.jsonl`
- `efs-backend/chatbot/nlp-engine/datasets/intents/out-of-scope.jsonl`
- `efs-backend/chatbot/nlp-engine/core/domain/domain-pack-contract.js`
- `efs-backend/chatbot/nlp-engine/core/domain/domain-pack-validator.js`
- `efs-backend/chatbot/nlp-engine/core/domain/domain-registry.js`
- `efs-backend/chatbot/nlp-engine/domain-packs/efs-erp/index.js`
- `efs-backend/chatbot/nlp-engine/domain-packs/fixtures/sample-retail-pack.js`
- `efs-backend/chatbot/nlp-engine/index.js`

---

## 17. Files Created, Modified and Unchanged

### Files Created
- `PHASE_5_5_0_MULTI_DOMAIN_CLASSIFICATION_ARCHITECTURE_BLUEPRINT.md`: This comprehensive architecture blueprint.

### Files Modified
- **None**. In strict adherence to Phase 5.5.0 read-only constraints, zero source files, datasets, models, or configuration were modified.

### Files Unchanged
- All existing application source code, models, datasets, tests, and documentation remain 100% untouched.

---

## 18. Database Declaration

**No database schema or data changes are required.**

---

## 19. Git Declaration

**No Git commands or operations were executed. Git status, log, diff, commit, and branch operations were completely avoided.**

---

## 20. Package Dependency Declaration

**No npm packages were installed, updated, or removed. Zero external dependencies were introduced.**

---

## 21. Production Isolation Declaration

**This audit and blueprint are strictly architectural and offline. Production routing, business handlers, stored procedures, authentication, authorization, and database execution remain untouched, disabled, and offline.**

---

## Final Decision

### **PASS**

The multi-domain classification and training architecture blueprint is technically feasible, enforces strict domain isolation, preserves the verified EFS production model, and provides a clear, stepwise path toward training and deploying independent classifiers for new ERP domains.

**Stop after Phase 5.5.0. Await explicit approval before beginning Phase 5.5.1.**

