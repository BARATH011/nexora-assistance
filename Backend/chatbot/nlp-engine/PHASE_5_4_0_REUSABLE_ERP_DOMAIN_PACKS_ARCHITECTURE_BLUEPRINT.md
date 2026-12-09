# PHASE 5.4.0 — REUSABLE ERP DOMAIN PACKS ARCHITECTURE AUDIT AND BLUEPRINT

**Subsystem**: Multilingual ERP NLP Engine — Domain Pack Architecture  
**Location**: `efs-backend/chatbot/nlp-engine/`  
**Date**: November 2, 2026  
**Phase Type**: Read-Only Architecture Audit & Blueprint  
**Status**: APPROVED & COMPLETE  
**Final Decision**: **PASS (READY FOR PHASE 5.4.1 IMPLEMENTATION)**  

---

## 1. Executive Summary

Phase 5.4.0 establishes the architectural blueprint for decoupling domain-specific ERP semantics from the generic multilingual NLP engine, enabling the engine to support multiple independent ERP products (e.g., EFS Fitness ERP, Retail ERP, Manufacturing ERP, Healthcare ERP) through pluggable, strongly validated **Domain Packs**.

Currently, the NLP engine (`efs-backend/chatbot/nlp-engine/`) provides industry-leading multilingual capabilities across English, Tamil Unicode, Tanglish, and Mixed phrasing, validated by an 804/804 passing test regression baseline. However, core modules currently embed assumptions specific to EFS Nexora ERP (e.g., fitness item codes like `IC2021`, fitness products like `treadmill`, stored procedure names like `sp_GetAccountBalance`, and hardcoded intent schemas).

This blueprint designs:
1. **Domain Pack Contract (`DomainPackDefinition`)**: A versioned, declarative JSON/CommonJS schema defining domain vocabulary, intent metadata, entity types, slot rules, clarification prompts, and dataset references.
2. **Domain-Neutral NLP Core**: A universal pipeline executing text normalization, language detection, feature extraction, linear classification, mention extraction, AST building, and context management independently of any specific business vertical.
3. **Domain Registry & Isolation**: A registry guaranteeing that tenant requests select a domain pack strictly via authenticated server-side tenant configuration, with strict isolation preventing vocabulary or context leakage across domains.
4. **EFS ERP Domain Pack Extraction Plan**: A zero-regression extraction of existing EFS semantics into `domains/efs-erp/`, preserving all 4 existing intent classes, single-turn AST contracts, and multi-turn workflows without breaking existing public exports.
5. **Strict Security Boundaries**: Re-affirming that domain packs define *semantic metadata only*. The NLP core and domain packs never access live databases, never generate or execute SQL, never resolve database entity IDs, and never bypass ERP authorization.

---

## 2. Existing Architecture Assessment

The existing stack and file organization in `efs-backend/chatbot/` comprises:
- **Host Application**: Node.js + Express (CommonJS), MSSQL database.
- **Legacy Chatbot Subsystem**: `efs-backend/chatbot/` (`memory.js`, handlers, routing) — remains isolated and untouched.
- **NLP Engine Subsystem**: `efs-backend/chatbot/nlp-engine/` (Phases 1 through 5.3.4).

### Key Architectural Strengths
- **In-Process & Offline**: Operates synchronously in pure Node.js with zero network or external LLM dependencies (0.296 ms/query latency, 3,370+ QPS).
- **Strong Multilingual Normalization**: Specialized normalizers for English, Tamil Unicode, Tanglish, and Mixed language queries.
- **Deterministic AST & Schema Validation**: Strongly typed AST with Gate 1–3 slot validation and complete `resolutionStatus: "UNRESOLVED"` invariants.
- **Cryptographic Multi-Turn Context**: HMAC-SHA256 session isolation (`ctx_key_...`), bounded FIFO history, atomic rollback, and bounded clarification state machine.
- **100% Test Baseline**: 804 / 804 passing tests across core regression, multi-turn context, and independent security batteries.

### Architectural Limitation
- **Monolithic Domain Coupling**: The NLP engine is tightly coupled to EFS Nexora's business entities (Customer `C8604`, Employee `EMP-TRP`, Product `treadmill`/`dumbbell`, Warehouse `WH-01`, Branch `BR-01`) and EFS stored procedure handlers. To deploy this engine for a different ERP vertical or tenant, EFS-specific logic must be refactored into modular packs.

---

## 3. Generic versus EFS-Specific Module Classification

An audit of all 25 modules in `efs-backend/chatbot/nlp-engine/` classifies each component into one of three architectural tiers:

```mermaid
graph TD
    subgraph TierA["Tier A: Generic NLP Core (Domain-Neutral)"]
        LD[language-detector.js]
        TN[text-normalizer.js]
        TMN[tamil-normalizer.js]
        TGN[tanglish-normalizer.js]
        FE[feature-extractor.js]
        IC[intent-classifier.js]
        CM[confidence-manager.js]
        DSR[date-slot-resolver.js]
        ASR[amount-slot-resolver.js]
        CE[comparison-extractor.js]
        CTX[context/ (Store, Schema, Validator)]
    end

    subgraph TierB["Tier B: EFS-Specific Domain Logic"]
        EV[entity-vocabulary.json]
        ERPV[erp-vocabulary.json]
        ISS[intent-slot-schemas.js]
        EE[entity-extractor.js (Code regexes & products)]
        AB[ast-builder.js (Hardcoded intents/scopes)]
        SV[slot-validator.js (Hardcoded handlers)]
        CL[context-language.js (Hardcoded words)]
        DS[datasets/ & models/ (EFS fitness training data)]
    end

    subgraph TierC["Tier C: Shared Infrastructure"]
        IDX[index.js (Public facade)]
        EP[entity-preserver.js]
        SR[slot-resolver.js]
        TR[training/ & evaluation/]
    end

    TierA --> TierC
    TierB --> TierC
```

### Detailed Classification Matrix

| Module Path | Primary Tier | Responsibilities | Classification Notes |
|---|---|---|---|
| `core/language-detector.js` | **Tier A (Generic)** | Regex & unicode block language detection (EN, TA, Tanglish, Mixed) | Fully domain-neutral. |
| `core/text-normalizer.js` | **Tier A (Generic)** | Punctuation stripping, whitespace collapsing, number preservation | Fully domain-neutral. |
| `core/tamil-normalizer.js` | **Tier A (Generic)** | Tamil Unicode cleaning, optional canonical tokenization | Fully domain-neutral. |
| `core/tanglish-normalizer.js` | **Tier A (Generic)** | Tanglish phonetic mapping, directive normalization (`kaatu`, `venum`) | Generic Dravidian-English phonetic logic. |
| `core/feature-extractor.js` | **Tier A (Generic)** | Word and character n-gram extraction (1-4 grams) | Fully domain-neutral mathematical vectorizer. |
| `core/intent-classifier.js` | **Tier A (Generic)** | Multinomial logistic regression, SGD, Softmax with temperature | Domain-neutral linear classifier. |
| `core/confidence-manager.js`| **Tier A (Generic)** | Margin calculation, ambiguity threshold evaluation | Generic statistical confidence calculator. |
| `core/date-slot-resolver.js`| **Tier A (Generic)** | Relative/absolute dates, calendar vs fiscal years, leap years | Universal temporal resolution. |
| `core/amount-slot-resolver.js`| **Tier A (Generic)** | Number, currency, and multiplier (`lakh`, `crore`, `k`) parsing | Universal numeric resolution. |
| `core/comparison-extractor.js`| **Tier A (Generic)** | Comparison operators (`greater than`, `less than`, `top N`) | Universal relational extraction. |
| `core/context/context-store.js`| **Tier A (Generic)** | TTL-managed in-memory session cache and distributed adapter | Universal session storage infrastructure. |
| `core/context/context-schema.js`| **Tier A (Generic)** | Context schema structure, byte limits, FIFO turn history | Generic conversation state schema. |
| `core/context/context-manager.js`| **Tier A (Generic)** | Length-prefixed HMAC-SHA256 session key derivation | Cryptographic security layer. |
| `core/context/context-validator.js`| **Tier A (Generic)** | Double-gate validation, atomic rollback orchestration | Generic validation state-machine. |
| `core/context/context-resolver.js`| **Tier A (Generic)** | Elliptical follow-up categorization | Follow-up intent heuristics. |
| `dictionaries/erp-vocabulary.json`| **Tier B (EFS Domain)** | General ERP terms and metrics (`balance`, `stock`, `turnover`) | Business terminology dictionary. |
| `dictionaries/entity-vocabulary.json`| **Tier B (EFS Domain)** | Entity markers, prefixes (`C`, `EMP`, `IC`), products (`treadmill`) | Specific to EFS fitness equipment domain. |
| `core/intent-slot-schemas.js` | **Tier B (EFS Domain)** | Intent schemas, mandatory slots, SP handlers (`sp_GetStockLevel`) | Pure EFS domain rules and stored procedure bindings. |
| `core/entity-extractor.js` | **Tier B (EFS Domain)** | Code regexes (`CUSTOMER_CODE_REGEX`, `PRODUCT_CODE_REGEX`), fitness products | Hardcodes fitness terms and code patterns. |
| `core/ast-builder.js` | **Tier B (EFS Domain)** | Action/scope mappings, intent validation, `COMPANY` scope blocking | Hardcodes 4 specific intent names. |
| `core/slot-validator.js` | **Tier B (EFS Domain)** | Validates intent/slot combinations against EFS schemas | Coupled to EFS intent schemas. |
| `core/context/context-language.js`| **Tier B (EFS Domain)** | Prepositional keywords (`warehouse`, `branch`, `sales`, `balance`) | Hardcodes fitness and branch nouns in `isGenericWord`. |
| `datasets/intents/*.jsonl` | **Tier B (EFS Domain)** | Labeled query examples for account balance, sales, stock | Fitness and accounting training corpora. |
| `models/intent-model.json` | **Tier B (EFS Domain)** | Serialized weights for 4 EFS intent classes | Model weights specific to EFS dataset. |
| `core/entity-preserver.js` | **Tier C (Shared)** | Placeholder substitution for protected tokens | Shared utility across pipeline. |
| `core/slot-resolver.js` | **Tier C (Shared)** | Aggregator invoking date, amount, and comparison resolvers | Shared utility. |
| `index.js` | **Tier C (Shared)** | Top-level facade exporting `processQuery` and submodules | Entry point coordinating modules. |

---

## 4. EFS-Specific Coupling Inventory

The audit identified 7 specific coupling points where EFS assumptions are hardcoded into core modules:

1. **Hardcoded Entity Code Prefixes (`core/entity-extractor.js`, lines 23–27)**:
   ```javascript
   const CUSTOMER_CODE_REGEX = /\b(C\d{3,6}|CUST-[A-Za-z0-9]+)\b/i;
   const EMPLOYEE_CODE_REGEX = /\b(EMP-[A-Za-z0-9]+|E\d{3,6})\b/i;
   const PRODUCT_CODE_REGEX = /\b(IC\d{3,6}[A-Za-z0-9]*|ITEM-[A-Za-z0-9]+|PROD-[A-Za-z0-9]+)\b/i;
   const WAREHOUSE_CODE_REGEX = /\b(WH-[A-Za-z0-9]+|GODOWN-[A-Za-z0-9]+)\b/i;
   const BRANCH_CODE_REGEX = /\b(BR-[A-Za-z0-9]+)\b/i;
   ```
   *Issue*: An ERP using SKU numbers (e.g. `SKU-9921`) or alphanumeric employee badges (e.g. `STAFF_102`) cannot be parsed without editing core code.

2. **Hardcoded Product Catalog Words (`core/entity-extractor.js`, lines 36–43)**:
   ```javascript
   const KNOWN_PRODUCTS = ['treadmill', 'dumbbell', 'dumbbells', 'elliptical', 'exercise bike', 'bench', 'weights', 'rod', 'plates', 'cable cross'];
   const KNOWN_TAMIL_PRODUCTS = ['டம்பல்', 'ட்ரேட்மில்', 'பொருட்கள்', 'பொருள்'];
   ```
   *Issue*: A pharmaceutical or apparel ERP cannot reuse this entity extractor without fitness equipment vocabulary falsely triggering.

3. **Database Stored Procedure Handlers (`core/intent-slot-schemas.js`, lines 15, 32, 54)**:
   ```javascript
   handler: 'sp_GetAccountBalance'
   handler: 'sp_GetEmployeeSales'
   handler: 'sp_GetStockLevel'
   ```
   *Issue*: The NLP schema registry directly names MSSQL stored procedures specific to EFS Nexora.

4. **Hardcoded Intent Enum in AST Builder (`core/ast-builder.js`, lines 29–35)**:
   ```javascript
   const ALLOWED_INTENTS = ['GET_ACCOUNT_BALANCE', 'GET_EMPLOYEE_SALES', 'GET_STOCK_LEVEL', 'OUT_OF_SCOPE', 'UNKNOWN'];
   ```
   *Issue*: New intents (e.g. `GET_PURCHASE_ORDER`, `GET_INVOICE_STATUS`) cannot be introduced by a new domain pack because the AST builder rejects them.

5. **Hardcoded Semantic Action & Scope Enums (`core/ast-builder.js`, lines 37–45)**:
   ```javascript
   const ALLOWED_ENTITY_TYPES = ['CUSTOMER', 'EMPLOYEE', 'PRODUCT', 'WAREHOUSE', 'BRANCH', 'VENDOR', 'COMPANY'];
   ```
   *Issue*: Other ERP domains may require `PATIENT`, `DOCTOR`, `POLICY`, `VEHICLE`, or `PROJECT`.

6. **Hardcoded Generic Exclusion Words in Context Engine (`core/context/context-language.js`, lines 177–187)**:
   ```javascript
   const GENERIC_WORDS = ['branch', 'warehouse', 'employee', 'customer', 'product', 'company', ...];
   ```
   *Issue*: Generic guardwords are hardcoded to fitness and retail distribution terms.

7. **Static Model Path in Engine Facade (`index.js`, line 33)**:
   ```javascript
   const MODEL_PATH = path.join(__dirname, 'models/intent-model.json');
   ```
   *Issue*: The engine assumes a single global model file rather than domain-specific model artifacts.

---

## 5. Proposed Domain Pack Contract Design

A Domain Pack is a validated, declarative bundle of configuration, schemas, vocabularies, and model artifacts that defines an ERP vertical.

### 5.1 Formal Contract Specification: `DomainPackDefinition`

```typescript
interface DomainPackDefinition {
  // 1. Metadata
  id: string;                     // Unique identifier: lowercase alphanumeric + hyphens (e.g. "efs-fitness-erp")
  name: string;                   // Human-readable display name (e.g. "EFS Nexora Fitness ERP")
  version: string;                // Semantic version (e.g. "1.0.0")
  engineCompatibility: string;    // SemVer range for NLP engine (e.g. "^5.4.0")
  description?: string;           // Optional summary

  // 2. Language Declarations
  supportedLanguages: Array<
    'ENGLISH' | 'TAMIL_UNICODE' | 'TANGLISH' | 'MIXED_TANGLISH_ENGLISH' | 'MIXED_TAMIL_ENGLISH'
  >;

  // 3. Entity Definitions
  entityTypes: {
    [entityTypeId: string]: {
      displayName: string;
      codePrefixes: string[];     // e.g. ["C", "CUST"]
      codeRegex?: RegExp | string;// e.g. "^(C\\d{3,6}|CUST-[A-Z0-9]+)$"
      keywords: {
        en: string[];             // e.g. ["customer", "client", "buyer"]
        ta?: string[];            // e.g. ["வாடிக்கையாளர்"]
        tanglish?: string[];      // e.g. ["vaadikkaiyaalar"]
      };
      catalogWords?: {
        en?: string[];            // e.g. ["treadmill", "dumbbell"]
        ta?: string[];            // e.g. ["டம்பல்", "ட்ரேட்மில்"]
      };
      isMasterEntity: boolean;    // true if maps to ERP master record (requires unresolved ID state)
    };
  };

  // 4. Intent & Slot Schemas
  intents: {
    [intentId: string]: {
      displayName: string;
      action: string;             // Semantic action (e.g. "GET_BALANCE", "GET_STOCK")
      metric: string;             // Semantic metric (e.g. "OUTSTANDING_AMOUNT", "STOCK_QUANTITY")
      scope: string;              // Primary scope (e.g. "CUSTOMER", "PRODUCT")
      isSupported: boolean;       // Operational support flag
      mandatorySlots: string[];   // Slot IDs required for complete interpretation (e.g. ["customer"])
      optionalSlots: string[];    // Slot IDs permitted but optional (e.g. ["dateRange"])
      allowedEntityTypes: string[];// Entity types valid for this intent
      clarificationBehavior: {
        [slotName: string]: {
          promptCode: string;     // e.g. "MISSING_CUSTOMER"
          promptText: {
            en: string;
            ta?: string;
            tanglish?: string;
          };
        };
      };
      handlerRef?: string;        // Opaque handler reference (e.g. "sp_GetAccountBalance")
    };
  };

  // 5. Action / Scope Compatibility Matrix
  actionScopeMatrix: {
    [action: string]: {
      [scope: string]: {
        isSupported: boolean;
        reason?: string;
        handlerRef?: string;
      };
    };
  };

  // 6. Generic Guard Words
  genericGuardWords: {
    en: string[];
    ta?: string[];
    tanglish?: string[];
  };

  // 7. Model and Dataset References
  modelArtifact: {
    path: string;                 // Relative path to serialized model JSON
    expectedChecksum?: string;    // SHA-256 integrity hash
    classes: string[];            // Expected class labels matching intent IDs
  };

  // 8. Domain-Specific Phrase & Temporal Overrides
  temporalPreferences?: {
    defaultFiscalYearStartMonth?: number; // 4 for April (Indian FY)
  };
}
```

### 5.2 Domain Pack Validation Rules

Before any domain pack is registered, it must pass a strict 7-point validation check:
1. **Schema Integrity**: Must validate against `DomainPackDefinition` structure without unrecognized properties.
2. **Intent/Entity Cross-Referencing**: Every slot in `mandatorySlots` and `optionalSlots` must map to a defined `entityType` or standard primitive slot (`date`, `dateRange`, `amount`, `comparison`).
3. **Model Compatibility**: Every class declared in `modelArtifact.classes` must exist in `intents`.
4. **Code Regex Safety**: Any supplied regex strings must be compile-safe and free from polynomial ReDoS vulnerabilities.
5. **No Executable Code**: Domain packs must be pure declarative data (`.json` or pure JSON-like `.js` exports). No executable functions or callbacks allowed inside the contract.
6. **Unique Identifiers**: Domain IDs must be globally unique within the engine runtime.
7. **Completeness of Clarifications**: Every mandatory slot must have a defined `clarificationBehavior` entry.

*A malformed or incomplete domain pack is rejected immediately during initialization with an `ERR_DOMAIN_PACK_INVALID` exception.*

---

## 6. Proposed Domain Registry Architecture

The `DomainRegistry` is a singleton service that manages domain pack registration, lifecycle, lookup, and validation.

```mermaid
classDiagram
    class DomainRegistry {
        -Map~string, DomainPack~ registry
        -string defaultDomainId
        +register(domainPack: object): void
        +get(domainId: string): DomainPack
        +has(domainId: string): boolean
        +list(): string[]
        +setDefault(domainId: string): void
        +getDefault(): DomainPack
        +validatePack(pack: object): ValidationResult
    }

    class DomainPack {
        +string id
        +string version
        +object entityTypes
        +object intents
        +object actionScopeMatrix
        +IntentClassifier classifier
        +getSchema(intentId: string): object
        +isSupported(action: string, scope: string): boolean
    }

    DomainRegistry "1" *-- "many" DomainPack : manages
```

### Server-Side Selection & Security Invariant
- **No Client Domain Spoofing**: The client request **never** supplies `domainId` as an unauthenticated parameter.
- **Tenant Context Authority**: The domain pack ID is resolved exclusively by the host backend from authenticated tenant configuration:
  $$\text{domainId} = \text{TenantConfigStore.getDomainForTenant}(\text{tenantId})$$
- If a tenant has no explicit domain pack configured, it safely defaults to `'efs-erp'`.
- Requesting an unregistered or unauthorized domain pack strictly throws `ERR_DOMAIN_NOT_FOUND`.

---

## 7. Domain-Neutral NLP Core Architecture

In the proposed architecture, the NLP Core operates completely free of business assumptions, acting as a domain-aware execution pipeline:

```mermaid
flowchart TD
    Req["Incoming Query (queryText, tenantId, clientSessionId)"] --> Auth["Authenticated Tenant Resolution"]
    Auth --> Reg["DomainRegistry.get(tenantDomainId)"]
    Reg --> Norm["Generic Multilingual Normalizer (EN, TA, Tanglish, Mixed)"]
    Norm --> Pres["Entity Preserver (Uses Pack Code Regexes)"]
    Pres --> Feat["Feature Extractor"]
    Feat --> Class["Domain Model Classifier (Pack Model Artifact)"]
    Class --> Mention["Mention Extractor (Uses Pack Vocab & Catalog)"]
    Mention --> Temp["Temporal & Numeric Extractor (Date, Amount, Comparison)"]
    Temp --> Ast["Generic AST Builder (Validates against Pack Intent Schemas)"]
    Ast --> Gate["Double-Gate Validator (Gate 1: Pack Schema, Gate 2: Pack Matrix, Gate 3: Security)"]
    Gate --> Ctx["Multi-Turn Context Manager (HMAC Session Isolation)"]
    Ctx --> Out["Standardized AST Output (resolutionStatus: UNRESOLVED)"]
```

### Responsibilities of the Domain-Neutral Core:
1. **Normalization**: Language detection and phonetic normalization execute identically across all domains.
2. **Generic Slot Extraction**: Date, financial year, leap year, amount multipliers, and comparative expressions remain universal.
3. **Pluggable Classification**: The classifier receives feature vectors and calculates Softmax probabilities using the weights of the *selected domain pack*.
4. **Parameterized Entity Extraction**: Generic token scanning matches mentions against the *selected domain pack's* code prefixes, keywords, and catalog lists.
5. **Universal AST Construction**: `buildAst(nlpResult, { domainPack })` validates intent and slots dynamically against `domainPack.intents` rather than a hardcoded enum.
6. **Multi-Turn Context Management**: Session HMAC keys incorporate `domainId` into the payload:
   $$\text{StorageKey} = \text{HMAC-SHA256}(\text{serverSecret}, \text{v1}:\text{len}(D):D:\text{len}(T):T:\text{len}(U):U:\text{len}(S):S)$$
   This guarantees that context cannot be cross-contaminated even if session IDs collide across different ERP domains.

---

## 8. Domain Isolation Strategy

Strict isolation boundaries prevent cross-domain contamination:

| Risk Dimension | Isolation Mechanism | Enforcing Component |
|---|---|---|
| **Vocabulary Leakage** | Vocabulary lists and catalog arrays are scoped strictly to the instantiated `DomainPack` instance; never registered as Node.js globals. | `DomainPack` instance closure |
| **Intent Name Collisions** | Intents from Domain A (e.g. `GET_BALANCE`) cannot be resolved when Domain B (e.g. `HEALTHCARE`) is active. | `DomainRegistry.get(domainId).intents` |
| **Model Weight Contamination** | Each domain pack loads its own `IntentClassifier` instance pointing to its own model file and checksum. | `DomainPack.classifier` |
| **Context Cross-Contamination** | Storage key derivation incorporates `tenantDomainId`. A tenant on Domain A cannot retrieve or deserialize a context belonging to Domain B. | `deriveSessionKey()` with domain namespace |
| **Runtime Mutation** | Domain pack definitions are deep-frozen (`Object.freeze`) upon registration. Modules cannot mutate another domain's slot rules at runtime. | `DomainRegistry.register()` freeze |

---

## 9. EFS ERP Domain Pack Extraction Plan

The existing EFS Nexora functionality will be cleanly encapsulated into `chatbot/nlp-engine/domains/efs-erp/` without any behavioral change:

### 9.1 Extracted EFS Domain Pack Directory Structure
```
chatbot/nlp-engine/domains/efs-erp/
├── index.js                     # DomainPackDefinition export
├── vocabulary/
│   ├── entity-vocabulary.json   # Customer, employee, product, warehouse, branch markers
│   ├── erp-vocabulary.json      # Balance, stock, sales, turnover terminology
│   └── fitness-catalog.json     # Treadmill, dumbbell, elliptical catalog words
├── schemas/
│   ├── intent-schemas.json      # Declarative schemas for 4 intent classes
│   └── action-scope-matrix.json # GET_BALANCE, SALES_TURNOVER, GET_STOCK matrices
└── models/
    └── intent-model.json        # 4-class logistic regression weights (Checksum-verified)
```

### 9.2 Preserved Functional Scope
- **Intents**: `GET_ACCOUNT_BALANCE`, `GET_EMPLOYEE_SALES`, `GET_STOCK_LEVEL`, `OUT_OF_SCOPE`.
- **Entities**: `CUSTOMER`, `EMPLOYEE`, `PRODUCT`, `WAREHOUSE`, `BRANCH`, `VENDOR`, `COMPANY`.
- **Slot Requirements**: Mandatory `customer` for balance, mandatory `employee` for employee sales, mandatory `product`/`warehouse` for stock level.
- **Clarification Behavior**: Preserves exact clarification prompts and bounded 3-attempt state machine.
- **Single-Turn AST Contract**: Output maintains exact 18 legacy top-level properties and strongly typed AST format.

---

## 10. Model and Dataset Isolation

```mermaid
graph LR
    subgraph DataIsolation["Dataset & Training Isolation"]
        D1["datasets/domains/efs-erp/"] --> T1["trainer.js --domain=efs-erp"]
        T1 --> M1["domains/efs-erp/models/intent-model.json"]
        D2["datasets/domains/retail-erp/"] --> T2["trainer.js --domain=retail-erp"]
        T2 --> M2["domains/retail-erp/models/intent-model.json"]
    end
    
    subgraph RuntimeIsolation["Runtime Execution Isolation"]
        M1 --> P1["EFS Domain Pack Instance"]
        M2 --> P2["Retail Domain Pack Instance"]
    end
```

### Principles:
1. **Provenance & Checksumming**: Every model artifact records `datasetChecksum`, `engineCompatibility`, `classes`, and `trainedAt`.
2. **Safe Fallback**: If a domain model artifact is corrupt or missing, the registry refuses to register the domain pack (`ERR_DOMAIN_MODEL_INVALID`). The engine never falls back to an arbitrary different domain's model.
3. **Training Script Parameterization**: Future training utilities accept an explicit `--domain=<domainId>` flag, training against that domain's dataset folder only.

---

## 11. Backward Compatibility Strategy

Zero breaking changes will occur for existing consumers:

### 11.1 Default Domain Behavior
Existing callers invoking `processQuery(text, options)` without domain options automatically use the default `'efs-erp'` domain pack:
```javascript
// Existing caller signature remains 100% identical:
const result = processQuery("Show customer balance for Skale Fitness");
```
Internally, `processQuery` resolves:
```javascript
const domainId = options.domainId || DomainRegistry.getDefaultDomainId(); // 'efs-erp'
const domainPack = DomainRegistry.get(domainId);
```

### 11.2 Preserved Public Exports in `index.js`
All 24 existing public exports in `chatbot/nlp-engine/index.js` will remain available:
- `processQuery`
- `buildAst`, `validateAst`
- `validateSlots`
- `INTENT_SLOT_SCHEMAS`, `ACTION_SCOPE_COMPATIBILITY_MATRIX`, `getSchema`, `getCompatibility`
- `ContextManager`, `deriveSessionKey`
- `InMemoryContextStore`, `DistributedContextStoreAdapter`
- `createEmptyContext`, `validateContextSchema`, `cloneContext`
- `resolveFollowUpCategory`, `mergeContextAndAst`, `validateMergedState`

For schemas, `INTENT_SLOT_SCHEMAS` and `ACTION_SCOPE_COMPATIBILITY_MATRIX` continue to point to the active default domain (`efs-erp`), ensuring 100% backward compatibility for all 804 existing tests.

---

## 12. Security Boundaries and Unresolved Blockers

### Strict Architectural Boundaries
The NLP Core and Domain Packs remain strictly an **offline linguistic interpretation layer**:
- **No SQL Generation or Execution**: Domain packs specify semantic `handlerRef` names (e.g. `sp_GetAccountBalance`) as metadata strings for downstream orchestrators. The NLP engine never generates SQL, executes queries, or opens database connections.
- **Zero Entity Resolution**: All entities extracted across any domain pack strictly maintain:
  $$\text{resolutionStatus} = \text{"UNRESOLVED"} \;\land\; \text{resolvedId} = \text{null} \;\land\; \text{candidateMatches} = []$$
- **No Authorization Decisions**: The domain pack specifies whether a semantic action/scope is conceptually supported, but does **not** perform user permissions or role checks.

### Unresolved Production Blockers (Carried from Phase 1)
The following production security blockers remain outside the scope of the NLP engine and must be resolved by the backend host before production enablement:
1. **Unparameterized SQL Handlers**: Legacy chatbot routes execute string-concatenated SQL queries vulnerable to injection.
2. **Unauthenticated Chatbot Endpoint**: Missing session token validation on legacy chatbot routes.
3. **Missing RBAC Authorization**: Chatbot does not enforce tenant role boundaries before executing stored procedures.
4. **Direct Client Execution**: Client-controlled query parameters directly trigger database procedures.

*This Phase 5.4.0 architecture blueprint does NOT resolve these host-level vulnerabilities and does NOT enable production chatbot routes.*

---

## 13. Future Implementation Roadmap

- **Phase 5.4.1 (Implementation)**: Implement `DomainRegistry`, `DomainPackDefinition` validator, domain-neutral core refactoring, and extraction of `efs-erp` domain pack.
- **Phase 5.4.2 (Independent Verification Audit)**: Read-only verification of domain pack registration, isolation, and 804-test backward compatibility.
- **Phase 5.4.3 (Second Domain Pack Prototype)**: Implement a lightweight second domain pack (e.g. `retail-pos` or `manufacturing-erp`) to verify multi-domain runtime coexistence without leakage.
- **Phase 5.4.4 (Final Domain Architecture Readiness Audit)**: Final audit confirming complete domain neutrality and readiness for Phase 6.0 integration.

---

## 14. File-Level Proposed Changes for Phase 5.4.1

When Phase 5.4.1 is authorized, the following surgical changes will be made:

### New Files to Create:
1. `core/domain/domain-registry.js`: Central registry managing validated domain packs.
2. `core/domain/domain-pack-validator.js`: Schema validation and integrity verification for domain packs.
3. `domains/efs-erp/index.js`: EFS Nexora ERP domain pack definition.
4. `domains/efs-erp/vocabulary/fitness-catalog.json`: Extracted fitness catalog terms.
5. `domains/efs-erp/schemas/intent-schemas.js`: Extracted EFS intent-slot schemas.
6. `domains/efs-erp/schemas/compatibility-matrix.js`: Extracted EFS action-scope compatibility matrix.

### Minimal Modifications to Existing Files:
1. `core/ast-builder.js`: Accept dynamic `domainPack` in options; use `domainPack.intents` instead of hardcoded list.
2. `core/entity-extractor.js`: Accept `domainPack` in options; dynamically use code prefixes and catalog terms.
3. `core/slot-validator.js`: Validate against `domainPack.intents` and `domainPack.actionScopeMatrix`.
4. `core/context/context-manager.js`: Incorporate `domainId` into HMAC session key calculation.
5. `index.js`: Wire `DomainRegistry`, register default `'efs-erp'`, and delegate options.

---

## 15. Testing Strategy for Phase 5.4.1

The future Phase 5.4.1 implementation must include a dedicated test battery (`tests/domain-pack-architecture.test.js`):
1. **Domain Pack Schema Validation**: Reject missing ID, malformed semver, missing mandatory slot clarification, or invalid regex.
2. **Registry Operations**: Test `register()`, `get()`, `has()`, `list()`, `setDefault()`. Rejection of duplicate registration.
3. **Cross-Domain Vocabulary Isolation**: Prove that registering Domain B with custom entities does not bleed into Domain A queries.
4. **Cross-Domain Context Isolation**: Prove that same `sessionId` with identical `userId` on different `domainId` derives distinct storage keys.
5. **Full Backward Compatibility Baseline**: Guarantee all **804 / 804 tests** in existing suites continue to pass with zero regressions:
   - `tests/run-all-tests.js` (415 tests)
   - `tests/context-multi-turn.test.js` (100 tests)
   - `tests/audit-phase532-battery.test.js` (245 tests)
   - `tests/phase533-clarification-refinement.test.js` (44 tests)
6. **Entity Security Invariant**: Re-verify all entities across all domains remain strictly `UNRESOLVED` with `resolvedId: null`.

---

## 16. Risks and Mitigation

| Risk | Impact | Likelihood | Mitigation Strategy |
|---|---|---|---|
| **Performance Overhead from Indirection** | Slight increase in latency from registry lookups | Low | Cache active `DomainPack` references; avoid object cloning in hot path; maintain <0.5 ms budget. |
| **Breaking Existing Imports** | Existing unit tests or callers break if `INTENT_SLOT_SCHEMAS` export changes | Medium | Maintain identical export aliases in `index.js` proxying directly to the default `efs-erp` domain pack. |
| **Model Weight Deserialization Cost** | Loading models for multiple domains consumes heap memory | Low | Implement lazy loading: domain model artifacts are parsed only when the domain is first invoked by a tenant. |
| **Malformed Third-Party Packs** | Faulty domain pack causes runtime crash | Medium | Strict 7-point validation on startup; packs failing validation are rejected before serving requests. |

---

## 17. Explicit Files Created, Modified, and Unchanged

### Files Created in Phase 5.4.0
- [`PHASE_5_4_0_REUSABLE_ERP_DOMAIN_PACKS_ARCHITECTURE_BLUEPRINT.md`](file:///c:/TechConz%20Nexora/ENERGY/efs-backend/chatbot/nlp-engine/PHASE_5_4_0_REUSABLE_ERP_DOMAIN_PACKS_ARCHITECTURE_BLUEPRINT.md): This architectural blueprint.

### Files Modified in Phase 5.4.0
- *None* (Strictly read-only architecture phase).

### Files Unchanged
- All existing source files, models, datasets, tests, configuration files, and reports remain 100% untouched.

---

## 18. Explicit Declarations

### Database Declaration
No database schema or data changes are required.

### Git Declaration
No Git commands or Git operations of any kind were executed during this phase.

### Package Dependency Declaration
No npm packages were installed, updated, or removed. Zero dependencies were altered.

### Production Isolation Declaration
The NLP engine remains completely isolated and offline. Production routing, business handlers, authentication, authorization, and legacy `chatbot/memory.js` remain untouched and disabled.

---

## Final Decision

### **PASS**

The Reusable ERP Domain Packs Architecture Blueprint is technically feasible, mathematically sound, preserves the 804-test baseline, guarantees strict security and entity invariants, and is ready for implementation in **Phase 5.4.1** upon explicit user instruction.

