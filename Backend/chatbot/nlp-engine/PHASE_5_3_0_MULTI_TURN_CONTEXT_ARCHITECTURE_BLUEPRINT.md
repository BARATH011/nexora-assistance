# PHASE 5.3.0 — MULTI-TURN CONVERSATION CONTEXT ARCHITECTURE BLUEPRINT

**Subsystem**: EFS Nexora ERP Multilingual NLP Engine  
**Location**: `efs-backend/chatbot/nlp-engine/`  
**Phase Type**: Strictly Read-Only Architecture Audit and Design  
**Date**: November 2, 2026  
**Final Readiness Recommendation**: **PASS** (Architecture fully specified; Phase 5.3.1 implementation ready to proceed)  

---

## 1. Executive Summary

This architecture blueprint specifies a reusable, deterministic, secure, and multilingual Multi-Turn Conversation Context Architecture for the EFS Nexora ERP chatbot NLP engine. 

Phases 1 through 5.2.3 established an isolated, high-throughput (4,102 queries/sec), sub-millisecond (243.37 µs) multilingual NLP engine supporting 4 core intent classes (`GET_ACCOUNT_BALANCE`, `GET_EMPLOYEE_SALES`, `GET_STOCK_LEVEL`, and `OUT_OF_SCOPE`), declarative AST construction, schema validation, and strict offline entity safety (`resolutionStatus: "UNRESOLVED"`, `resolvedId: null`). 

However, the existing NLP engine operates on a single-turn, stateless basis. When users issue follow-up statements—such as elliptical period refinements (*"Last month"*), entity replacements (*"Show Arun instead"*), comparative extensions (*"Compare with previous month"*), or clarification answers (*"Priya"* in response to *"Which employee?"*)—stateless single-turn evaluation fails or yields `OUT_OF_SCOPE`. 

This blueprint designs the next evolution: **Phase 5.3 Context Layer** (`core/context/`), introducing:
1. **A Strongly Typed Conversation Context Schema (`ConversationContextSchema`)** enforcing versioned, bounded session state.
2. **Deterministic 12-Class AST Context Merging** distinguishing new queries, entity replacements, date modifications, filter additions, clarification answers, and ambiguous follow-ups.
3. **Multilingual Context Resolution** supporting English, Tamil Unicode, Tanglish, and code-switched reference constructs (*"அதே"*, *"pona month"*, *"Arun instead kaatu"*).
4. **Strict Session and Tenant Isolation** ensuring zero cross-session or cross-tenant leakage via cryptographically derived session keys.
5. **Zero-Database Offline Invariance** guaranteeing that merged entities strictly remain `UNRESOLVED` with `resolvedId: null`, preventing the critical entity bypass defect found in the legacy memory implementation.
6. **Double-Gate Re-Validation**: Every merged AST is re-validated through `validateAst()` and `validateSlots()` before adoption, with automatic rollback upon invalidity.

---

## 2. Existing Memory Implementation Audit (`chatbot/memory.js`)

A thorough forensic audit of the legacy conversation memory located at `efs-backend/chatbot/memory.js` was conducted. The findings are summarized below:

```
+-----------------------------------------------------------------------------------------+
|                               LEGACY MEMORY AUDIT MATRIX                                 |
+--------------------------+------------------------------------+-------------------------+
| Architectural Property   | Current Implementation             | Vulnerability / Defect   |
+--------------------------+------------------------------------+-------------------------+
| Storage Mechanism        | Process-local `Map()` in Node.js   | State lost on restart;  |
|                          | process memory                     | multi-replica failure   |
+--------------------------+------------------------------------+-------------------------+
| Session Identification   | Raw client-provided string         | Predictable/forgeable;  |
|                          | `conversationId`                   | cross-user leakage risk |
+--------------------------+------------------------------------+-------------------------+
| Turn Tracking            | Unbounded array append, sliced to  | No turn IDs or causality|
|                          | 5 messages                         | tracking                |
+--------------------------+------------------------------------+-------------------------+
| TTL & Expiration         | No TTL; keys persist until process | Memory leak vector over |
|                          | crash or manual clear()            | prolonged uptime        |
+--------------------------+------------------------------------+-------------------------+
| Data Structure Stored    | Ad-hoc unstructured `spec` dict   | Does not store or track |
|                          | (`task`, `entity`, `period`)       | ASTs                    |
+--------------------------+------------------------------------+-------------------------+
| Entity Security          | Injects `resolvedId`, `code`, and  | CRITICAL DEFECT:        |
|                          | `resolvedName` from DB into state  | Bypasses offline entity |
|                          | (Lines 340-350)                    | isolation invariant     |
+--------------------------+------------------------------------+-------------------------+
| Database Coupling        | Directly calls `getLastTurnFromDb` | Couples NLP engine to   |
|                          | with live SQL connection `pool`    | live SQL database       |
+--------------------------+------------------------------------+-------------------------+
| Linguistic Scope         | Hardcoded English regexes only     | Zero Tamil or Tanglish  |
|                          | (e.g. `january`, `overdue`)        | support for follow-ups  |
+--------------------------+------------------------------------+-------------------------+
```

### Detailed Forensic Findings:

1. **Critical Entity Security Violation (`BUG-MEM-01`)**:
   In `chatbot/memory.js` lines 340–352 (`enrichFromHistory`), the implementation restores previous context by executing:
   ```javascript
   if (prevId) enriched.resolvedId = prevId;
   if (prevCode) enriched.resolvedCode = prevCode;
   if (prevName) enriched.resolvedName = prevName;
   ```
   This injects confirmed database entity primary keys and master-data identifiers directly into downstream processing. In the Phase 5 architecture, the NLP engine is strictly an offline interpretation layer where all entities must remain `resolutionStatus: "UNRESOLVED"` with `resolvedId: null`. The legacy `memory.js` completely violates this boundary.

2. **Session Hijacking and Cross-Tenant Collision (`BUG-MEM-02`)**:
   `ConversationMemory.prototype.sessions` indexes sessions purely by `conversationId` without validating tenant or user ownership. If a malicious client provides another user's or tenant's `conversationId`, the server blindly returns that conversation's past queries and entity records.

3. **Memory Leakage via Missing TTL (`BUG-MEM-03`)**:
   `this.sessions` is never pruned using a time-to-live mechanism. In a production system processing thousands of conversations daily, the Node.js process memory steadily increases until V8 triggers out-of-memory crashes.

4. **Monolithic Multi-Replica Failure (`BUG-MEM-04`)**:
   Because storage is process-local `Map()`, horizontal scaling across multiple container replicas results in inconsistent context retrieval: Turn 1 hitting Pod A stores memory in Pod A, but Turn 2 hitting Pod B results in "noContext: true".

5. **Lack of AST Integration**:
   The legacy memory code predates the Phase 5 strongly typed AST and schema validation layers. It cannot validate whether a merged follow-up query violates semantic constraints (such as inverted date bounds or unauthorized scopes).

---

## 3. Current NLP Architecture and Integration Points

The existing NLP engine (`efs-backend/chatbot/nlp-engine/`) operates through a clean, synchronous, 9-stage pipeline inside `index.js`:

```mermaid
flowchart LR
    A["Raw Query"] --> B["Language Detector"]
    B --> C["Entity Preserver"]
    C --> D["Multilingual Normalizer"]
    D --> E["Intent Classifier"]
    E --> F["Confidence Manager"]
    F --> G["Entity Extractor"]
    G --> H["Slot Resolvers"]
    H --> I["AST Builder"]
    I --> J["Slot Validator"]
    J --> K["Stateless Result"]
```

### Architecture Gaps in Follow-Up Processing:
- When a user inputs an elliptical query like `"Last month"`, the intent classifier receives a token fragment without a verb or entity. It classifies it as `OUT_OF_SCOPE` (or low confidence `AMBIGUOUS`).
- Currently, `processQuery(query, options)` does not accept a session context parameter.
- The pipeline terminates at Stage 9 with `ast` and `ast.validation`, with no hooks to examine preceding ASTs or incorporate prior state.

### Planned Clean Non-Breaking Hook:
The future context integration in Phase 5.3.1 will enhance `processQuery` with an optional `options.context` parameter:
```javascript
function processQuery(query, options = {}) {
  // Existing Stages 1-9 run statelessly to build rawTurnAst
  const rawResult = ...; 

  // Stage 10: Optional Multi-Turn Context Resolution (Phase 5.3)
  if (options.sessionId && options.contextStore) {
    return resolveConversationContext(rawResult, options);
  }

  return rawResult; // 100% backward-compatible single turn
}
```

---

## 4. Proposed Context Architecture (`core/context/`)

To preserve modularity, testability, and separation of concerns, the multi-turn context engine will reside in a dedicated directory: `chatbot/nlp-engine/core/context/`.

```mermaid
graph TD
    subgraph "core/context/"
        CM["context-manager.js<br/>(Orchestrator)"]
        CS["context-store.js<br/>(Pluggable Storage Abstraction)"]
        CR["context-resolver.js<br/>(Follow-up Classifier & Dispatcher)"]
        CG["context-merger.js<br/>(Deterministic AST Merger)"]
        CX["context-schema.js<br/>(Schema & Validation Contracts)"]
        CV["context-validator.js<br/>(Pre/Post AST Invariant Gates)"]
        CL["context-language.js<br/>(Multilingual Reference Lexicon)"]
    end

    Input["processQuery(query, { sessionId, tenantId, userId })"] --> CM
    CM --> CS
    CS -->|"Fetch Active Context"| CM
    CM --> CR
    CR --> CL
    CR -->|"Classify Query Type"| CG
    CG --> CV
    CV -->|"validateAst & validateSlots"| CM
    CM -->|"Save Updated Context"| CS
    CM --> Output["Contextual NLP Result"]
```

### Module Responsibilities:

1. **`context-schema.js`**:
   - Defines the versioned `ConversationContextSchema` specification.
   - Enforces immutability, data types, required keys, and limits.
2. **`context-store.js`**:
   - Provides an abstract interface `IContextStore` with implementations:
     - `InMemoryContextStore`: Process-local Map with active TTL cleanup (used for offline tests and development).
     - `ExternalCacheContextStore`: Interface for production caches (Redis/Memcached) without embedding dependencies in the core NLP engine.
3. **`context-resolver.js`**:
   - Inspects the current turn AST and prior context.
   - Categorizes the incoming query into one of the 12 deterministic follow-up classes using structural AST signals and multilingual reference markers.
4. **`context-merger.js`**:
   - Implements the deterministic AST merge rules.
   - Applies entity replacement, date replacement, comparison addition, or slot filling while preserving the root semantic action and metric.
5. **`context-validator.js`**:
   - Double-gate validation: Passes the merged AST through `validateAst()` and `validateSlots()`.
   - Guarantees strict entity containment (`resolutionStatus: "UNRESOLVED"`, `resolvedId: null`).
   - Executes atomic rollback if validation fails.
6. **`context-language.js`**:
   - Multilingual lexicon of reference particles, pronouns, continuation words, and reset cues across English, Tamil Unicode, and Tanglish.
7. **`context-manager.js`**:
   - High-level orchestrator interfacing directly with `index.js`.
   - Handles session key hashing, TTL refreshes, concurrency gating, and logging sanitization.

---

## 5. Conversation State Model (`ConversationContextSchema`)

The conversation state is represented by an immutable, bounded, versioned JSON document. It retains only the semantic interpretation state necessary to interpret subsequent turns—never raw conversational transcripts or sensitive database payloads.

### Schema Specification (`version: "1.0.0"`)

```json
{
  "$schema": "https://efs-nexora.erp/schemas/nlp-context-v1.json",
  "schemaVersion": "1.0.0",
  "sessionId": "ctx_9f83a2c4e8b14a27",
  "tenantIdHash": "ten_e3b0c44298fc1c14",
  "userIdHash": "usr_ca978112ca1bbdcaf",
  "turnId": "turn_04",
  "previousTurnId": "turn_03",
  "createdAt": "2026-11-02T12:00:00.000Z",
  "updatedAt": "2026-11-02T12:02:15.120Z",
  "expiresAt": "2026-11-02T12:17:15.120Z",
  "ttlSeconds": 900,
  
  "semanticState": {
    "activeIntent": "GET_EMPLOYEE_SALES",
    "activeAction": "SALES_TURNOVER",
    "activeMetric": "TOTAL_SALES",
    "activeScope": "EMPLOYEE",
    "isSupported": true,
    
    "entities": {
      "customer": null,
      "employee": {
        "type": "EMPLOYEE",
        "originalText": "Priya",
        "normalizedText": "Priya",
        "code": null,
        "confidence": 0.95,
        "source": "CONTEXTUAL_ROLE",
        "resolutionStatus": "UNRESOLVED",
        "resolvedId": null,
        "candidateMatches": []
      },
      "product": null,
      "warehouse": null,
      "branch": null,
      "company": null
    },
    
    "temporal": {
      "dateRange": {
        "fromDate": "2026-10-01",
        "toDate": "2026-10-31",
        "type": "LAST_MONTH",
        "expression": "last month",
        "isFiscal": false
      }
    },
    
    "numeric": {
      "amount": null
    },
    
    "comparison": null,
    "filters": [],
    "groupBy": [],
    "sorting": null
  },
  
  "clarificationState": {
    "status": "NONE",
    "promptCode": null,
    "missingSlot": null,
    "targetSchema": null,
    "initiatedTurnId": null
  },
  
  "provenance": {
    "lastTurnQuery": "last month",
    "detectedLanguage": "ENGLISH",
    "mergeHistory": [
      {
        "turn": 1,
        "action": "INIT",
        "query": "Show Priya's sales",
        "intent": "GET_EMPLOYEE_SALES"
      },
      {
        "turn": 2,
        "action": "DATE_ADDITION",
        "query": "last month",
        "appliedSlot": "temporal.dateRange"
      }
    ]
  }
}
```

### Field Definitions & Type Constraints:

| Field Path | Type | Nullable | Required | Validation Rule |
| :--- | :--- | :--- | :--- | :--- |
| `schemaVersion` | `string` | No | Yes | Strictly `"1.0.0"` |
| `sessionId` | `string` | No | Yes | 16-64 hex/alphanumeric chars (`^ctx_[a-f0-9]{16,64}$`) |
| `tenantIdHash` | `string` | No | Yes | Cryptographic HMAC hash of tenant ID |
| `userIdHash` | `string` | No | Yes | Cryptographic HMAC hash of authenticated user ID |
| `turnId` | `string` | No | Yes | Monotonically increasing turn identifier |
| `createdAt` | `string` | No | Yes | ISO 8601 UTC timestamp |
| `updatedAt` | `string` | No | Yes | ISO 8601 UTC timestamp |
| `expiresAt` | `string` | No | Yes | ISO 8601 UTC timestamp (`updatedAt + ttlSeconds`) |
| `ttlSeconds` | `integer`| No | Yes | Default: 900 (15 minutes), Range: 60–3600 |
| `semanticState.activeIntent` | `string` | No | Yes | Allowed intents: 4 supported + `UNKNOWN` |
| `semanticState.activeAction` | `string` | No | Yes | Canonical action from `INTENT_SLOT_SCHEMAS` |
| `semanticState.activeScope`  | `string` | No | Yes | Canonical scope from `INTENT_SLOT_SCHEMAS` |
| `semanticState.entities.*`   | `object` | Yes | Yes | If present, MUST have `resolutionStatus: "UNRESOLVED"` |
| `clarificationState.status`  | `string` | No | Yes | Enum: `NONE`, `PENDING`, `ANSWERED`, `EXPIRED`, `CANCELLED` |

---

## 6. Multi-Turn Context Merge Algorithm

The merge engine evaluates incoming queries against 12 mutually exclusive structural categories:

```mermaid
flowchart TD
    Start["Incoming Query + Prior Context"] --> Q1{"Is Context Present & Active?"}
    Q1 -- No --> S1["1. New Independent Query"]
    Q1 -- Yes --> Q2{"Contains Explicit Reset Cue?<br/>(e.g., 'Now show...', 'Cancel')"}
    Q2 -- Yes --> S1
    Q2 -- No --> Q3{"Is Clarification Pending?"}
    Q3 -- Yes --> S10["10. Clarification Answer"]
    Q3 -- No --> Q4{"Contains Explicit Entity Swap?<br/>(e.g., 'Show Arun instead')"}
    Q4 -- Yes --> S3["3. Entity Replacement"]
    Q4 -- No --> Q5{"Contains Comparison Marker?<br/>(e.g., 'Compare with...')"}
    Q5 -- Yes --> S6["6. Comparison Addition"]
    Q5 -- No --> Q6{"Contains Date Reference Only?<br/>(e.g., 'Last month', 'Today')"}
    Q6 -- Yes --> Q6a{"Prior Date Exists?"}
    Q6a -- Yes --> S4["4. Date Replacement"]
    Q6a -- No --> S5["5. Date Addition"]
    Q6 -- No --> Q7{"Contains Filter Modifier?<br/>(e.g., 'Only warehouse 8')"}
    Q7 -- Yes --> S7["7. Filter Addition"]
    Q7 -- No --> Q8{"Contains Filter Removal?<br/>(e.g., 'All warehouses')"}
    Q8 -- Yes --> S8["8. Filter Removal"]
    Q8 -- No --> Q9{"Is Correction Phrase?<br/>(e.g., 'No, I meant Priya')"}
    Q9 -- Yes --> S9["9. Explicit Correction"]
    Q9 -- No --> Q10{"Is Ambiguous Follow-Up?<br/>(e.g., 'last one', 'that one')"}
    Q10 -- Yes --> S11["11. Ambiguous Follow-Up"]
    Q10 -- No --> Q11{"Is Unsupported Scope Refinement?<br/>(e.g., 'across all branches')"}
    Q11 -- Yes --> S12["12. Unsupported Follow-Up"]
    Q11 -- No --> S2["2. Standard Context Continuation"]
```

### Detailed Merge Specifications for All 12 Categories:

#### 1. New Independent Query (Intent Reset)
- **Trigger**: Incoming query possesses an independent confident intent (e.g. `GET_ACCOUNT_BALANCE` following `GET_EMPLOYEE_SALES`) OR explicit reset syntax (*"Now check balance"*, *"Reset"*, *"Instead show customer balance"*).
- **Merge Behavior**: Wipe prior `semanticState`. Construct completely fresh AST from Turn N query. Increment turn count.
- **Example**:
  - Turn 1: *"Show Priya sales last month"*
  - Turn 2: *"Now show customer outstanding balance"*
  - Result: Active intent: `GET_ACCOUNT_BALANCE`, scope: `CUSTOMER`. Employee `Priya` and date `last month` are completely discarded.

#### 2. Follow-Up Query (Contextual Continuation)
- **Trigger**: Elliptical query adding subordinate context to current intent without replacing core entities.
- **Merge Behavior**: Retain `activeIntent`, `activeAction`, `activeScope`, and existing entities; merge newly specified parameters.

#### 3. Entity Replacement
- **Trigger**: Syntax matching `<Name> instead`, `what about <Name>`, `how about <Name>`, `switch to <Name>`.
- **Merge Behavior**: Replace the target entity slot (`entities.employee` or `entities.customer`) with the new entity mention. Retain `activeIntent`, date filters, and metric. The new entity strictly receives `resolutionStatus: "UNRESOLVED"`, `resolvedId: null`, `candidateMatches: []`.
- **Example**:
  - Turn 1: *"Show Priya's sales last month"*
  - Turn 2: *"Show Arun instead"*
  - Result: Employee replaced with `Arun` (UNRESOLVED). Date `last month` and intent `GET_EMPLOYEE_SALES` retained.

#### 4. Date Replacement
- **Trigger**: New query consists solely or primarily of a temporal expression when context already contains a date range.
- **Merge Behavior**: Overwrite `temporal.dateRange` with the newly resolved date range. Retain intent, entities, and filters.
- **Example**:
  - Turn 1: *"Show Priya's sales for Q1"*
  - Turn 2: *"Last month"*
  - Result: Date overwritten to `LAST_MONTH` (2026-10-01 to 2026-10-31). Priya retained.

#### 5. Date Addition
- **Trigger**: Temporal expression provided for an active context currently lacking a date range.
- **Merge Behavior**: Set `temporal.dateRange` to newly resolved dates. Retain all other context.

#### 6. Comparison Addition
- **Trigger**: Query introduces comparative syntax (*"compare with previous month"*, *"versus last year"*).
- **Merge Behavior**: Populate `comparison` slot with operator `COMPARE_PERIOD` and secondary date bounds. Ensure base date remains unaffected.
- **Example**:
  - Turn 1: *"Show Priya's sales last month"*
  - Turn 2: *"Compare with previous month"*
  - Result: Base date: `LAST_MONTH`, comparison target: `PREVIOUS_PERIOD` (September 2026).

#### 7. Filter Addition
- **Trigger**: Prepositional filter phrase specifying warehouse, branch, or status (*"Only warehouse 8"*, *"for Chennai branch"*).
- **Merge Behavior**: Append constraint to `filters[]`. Extract and attach entity (`warehouse` or `branch`) as UNRESOLVED.

#### 8. Filter Removal
- **Trigger**: Universal reset syntax (*"all warehouses"*, *"across all branches"*, *"clear filters"*).
- **Merge Behavior**: Clear target filter from `filters[]` or reset associated entity slot to `null`.

#### 9. Explicit Correction
- **Trigger**: Negation cue followed by corrected term (*"No, I meant Priya"*, *"Not treadmill, dumbbell"*).
- **Merge Behavior**: Remove incorrectly matched entity, attach corrected entity mention, preserve remaining context.

#### 10. Clarification Answer
- **Trigger**: Context has `clarificationState.status === "PENDING"`, and incoming message provides the demanded slot.
- **Merge Behavior**: Fill missing slot. Set `clarificationState.status = "ANSWERED"`. Trigger re-validation.
- **Example**:
  - Turn 1: *"Show employee sales"* -> Assistant: *"Which employee?"* (`status: "PENDING"`, `missingSlot: "employee"`)
  - Turn 2: *"Priya"*
  - Result: `entities.employee` populated with mention `"Priya"`. Intent `GET_EMPLOYEE_SALES` validated and confirmed.

#### 11. Ambiguous Follow-Up
- **Trigger**: Pronominal or demonstrative reference lacking unambiguous antecedent (*"last one"*, *"that item"*, *"do that"*).
- **Merge Behavior**: Do NOT fabricate values. Transition to `clarificationState.status = "AMBIGUOUS"`. Demand specific entity/slot.

#### 12. Unsupported Follow-Up
- **Trigger**: Follow-up modifies context into an unsupported action/scope matrix combination (*"Now compare sales across all branches"*).
- **Merge Behavior**: Schema lookup maps to unsupported schema (`BRANCH_SALES_COMPARISON`). Set `provenance.isSupported = false`, `canExecuteHandler = false`. Preserve previous valid state for next turn recovery.

---

## 7. Context Update and Conflict-Resolution Rules

To eliminate nondeterministic state drift, context updates follow a formal priority matrix:

```
+-----------------------------------------------------------------------------------------------+
|                                  CONFLICT-RESOLUTION MATRIX                                    |
+--------------------------+-----------------------+--------------------+-----------------------+
| Conflict Scenario        | Primary Rule          | Action Taken       | Invariant Preserved   |
+--------------------------+-----------------------+--------------------+-----------------------+
| New Intent vs Old Intent | Intent Precedence     | Overwrite intent;  | Zero entity leakage   |
|                          |                       | wipe entities      | across intents        |
+--------------------------+-----------------------+--------------------+-----------------------+
| Single Entity Swap       | Explicit Replacement  | Replace entity;    | New entity is strictly|
| ("Arun instead")         |                       | keep dates/metric  | UNRESOLVED            |
+--------------------------+-----------------------+--------------------+-----------------------+
| Entity Addition          | Scope Compatibility   | If schema supports | Single-entity schemas |
| ("Also show Arun")       |                       | multi-entity, add; | reject multi-entity;  |
|                          |                       | else ask clarify   | no silent overwrite   |
+--------------------------+-----------------------+--------------------+-----------------------+
| Date Range Collision     | Recency Principle     | Later date replaces| Chronology invariant: |
|                          |                       | earlier date       | fromDate <= toDate    |
+--------------------------+-----------------------+--------------------+-----------------------+
| Conflicting Date Filters | Disambiguation Rule   | Reject merge; set  | Inverted dates cannot |
| ("this month last year") |                       | AMBIGUOUS status   | enter AST             |
+--------------------------+-----------------------+--------------------+-----------------------+
| Missing Mandatory Slot   | Clarification Gating  | Mark PENDING;      | canExecuteHandler is  |
| on Follow-Up             |                       | set clarification  | strictly false        |
+--------------------------+-----------------------+--------------------+-----------------------+
| Post-Merge Validation    | Atomic Rollback       | Discard merge; keep| Zero corrupted ASTs   |
| Failure                  |                       | prior valid state  | ever stored           |
+--------------------------+-----------------------+--------------------+-----------------------+
```

### Distinction: *"Show Arun instead"* vs *"Also show Arun"*
- **`Show Arun instead`**: Parsed as Category 3 (`Entity Replacement`). The existing `employee` slot is overwritten with `Arun`.
- **`Also show Arun`**: Parsed as an additive comparative request. Because the current schema `GET_EMPLOYEE_SALES_EMPLOYEE` supports single-employee inquiries and `COMPARE.EMPLOYEE` is unsupported in the current release (`isSupported: false`), the engine refuses to silently overwrite `Priya` and returns clarification: *"Comparative analysis between multiple sales reps is not supported. Would you like to check Arun's sales instead?"*

---

## 8. Multilingual Context Understanding Strategy

The context layer must resolve elliptical follow-ups across English, Tamil Unicode, Tanglish, and code-switched variations without requiring an external translation service or LLM.

### Multilingual Reference Lexicon (`core/context/context-language.js`)

| Semantic Role | English Markers | Tamil Unicode Markers | Tanglish Markers |
| :--- | :--- | :--- | :--- |
| **Demonstrative / Same** | `same`, `that`, `the same` | `அதே`, `அந்த` | `adhe`, `andha`, `athe` |
| **Replacement / Instead** | `instead`, `change to`, `switch to` | `பதிலாக`, `அதற்கு பதிலாக` | `instead`, `arun ah kaatu`, `pathila` |
| **Additive / Also** | `also`, `too`, `and` | `கூட`, `மற்றும்`, `உம்` suffix | `kooda`, `serthu`, `um` |
| **Past / Previous** | `previous`, `last`, `past` | `முந்தைய`, `கடந்த` | `munnaadi`, `pona`, `kazhinja` |
| **Only / Restriction** | `only`, `just` | `மட்டும்` | `mattum` |
| **Pronoun References** | `him`, `her`, `his`, `its` | `அவருக்கு`, `அவரது`, `அதன்` | `avarukku`, `avanga`, `adhukku` |

### Multilingual Turn Progression Examples:

#### Scenario 1: Pure Tamil Unicode Date Refinement
- **Turn 1**: `"பிரியாவின் விற்பனை அறிக்கை காட்டு"`
  - Interpreted AST: `intent: GET_EMPLOYEE_SALES`, `employee: பிரியா` (UNRESOLVED), `date: null`.
- **Turn 2**: `"கடந்த மாதம்"`
  - Language: `TAMIL_UNICODE`.
  - Context Resolver: Maps `"கடந்த மாதம்"` -> `LAST_MONTH` date addition.
  - Merged AST: `intent: GET_EMPLOYEE_SALES`, `employee: பிரியா`, `dateRange: 2026-10-01 to 2026-10-31`.

#### Scenario 2: Tanglish Entity Swap
- **Turn 1**: `"Priya oda sales evvalavu?"`
  - Interpreted AST: `intent: GET_EMPLOYEE_SALES`, `employee: Priya`.
- **Turn 2**: `"Arun ah kaatu"`
  - Language: `TANGLISH`.
  - Context Resolver: Recognizes accusative particle `ah` with verb `kaatu` as Category 3 Entity Replacement.
  - Merged AST: `intent: GET_EMPLOYEE_SALES`, `employee: Arun` (UNRESOLVED).

#### Scenario 3: Mixed Tamil-English Comparative Continuation
- **Turn 1**: `"Priya sales last month kaatu"`
  - Interpreted AST: `intent: GET_EMPLOYEE_SALES`, `employee: Priya`, `date: LAST_MONTH`.
- **Turn 2**: `"அதே report previous month compare pannu"`
  - Language: `MIXED_TAMIL_ENGLISH`.
  - Reference word: `"அதே"` (same) + `"compare pannu"` (comparison).
  - Context Resolver: Preserves `Priya`, base date `LAST_MONTH`, attaches comparison for previous month.

---

## 9. Clarification State Machine

The conversation context manages clarification dialogs using a deterministic finite state machine:

```mermaid
stateDiagram-v2
    [*] --> NONE
    NONE --> PENDING: Missing Mandatory Slot or Ambiguous Query
    PENDING --> ANSWERED: User Provides Demanded Slot Mention
    PENDING --> EXPIRED: Session Inactivity Exceeds TTL
    PENDING --> CANCELLED: User Issues Explicit Reset / New Query
    PENDING --> AMBIGUOUS: User Provides Contradictory Input
    ANSWERED --> NONE: AST Re-Validated & Execution Evaluated
    AMBIGUOUS --> PENDING: Re-Prompt User with Disambiguation Options
    CANCELLED --> NONE: Context Cleaned
    EXPIRED --> [*]
```

### State Definitions:
1. **`NONE`**: Standard steady state. No pending prompts.
2. **`PENDING`**: Assistant has prompted the user for a specific missing slot (e.g. `missingCustomer` or `missingEmployee`). The context freezes and awaits resolution.
3. **`ANSWERED`**: The immediate next turn matches the demanded slot type. The slot is injected, and the state advances.
4. **`EXPIRED`**: The user failed to reply within the TTL window (default: 15 minutes). The pending clarification is discarded.
5. **`CANCELLED`**: The user abandoned the clarification by asking an entirely different question (*"Cancel"*, *"Check stock instead"*).
6. **`AMBIGUOUS`**: User's answer matched multiple candidate slot types or was gibberish.

---

## 10. Session Isolation and Security Architecture

Security and isolation are non-negotiable architectural requirements. Conversational context must never allow one user to observe or influence another user's session.

```mermaid
flowchart TD
    Req["Incoming API Request"] --> Auth["Authenticated Backend Gateway"]
    Auth --> Val{"Validate JWT & Tenant ID"}
    Val -- Valid --> Deriv["Derive Cryptographic Session Key<br/>HMAC-SHA256(tenantId + ':' + userId + ':' + clientSessionId)"]
    Val -- Invalid --> Reject["401 / 403 Forbidden"]
    Deriv --> Ctx["NLP Context Layer"]
    Ctx --> Store[("Context Store")]
    Store -->|"Isolated Partition"| Ctx
```

### Security Boundary Guarantees:

1. **Cryptographically Derived Session Keys**:
   - Clients supply an ephemeral `sessionId`.
   - The server **never** uses the raw client `sessionId` as a storage lookup key.
   - The actual storage key is computed server-side via:
     $$\text{StorageKey} = \text{HMAC-SHA256}(\text{TenantId} \parallel \text{UserId} \parallel \text{ClientSessionId})$$
   - It is mathematically impossible for a user in Tenant A to access or collide with a session in Tenant B, even if both generate the identical client string `session_01`.

2. **Authorization Non-Interference**:
   - The NLP context layer **never** performs authentication or authorization checks.
   - Restored context **never** grants permissions to ERP data.
   - Permissions are enforced exclusively by the backend service when handling validated requests.

3. **No Database Modification**:
   - Context operations are 100% in-process. No SQL queries or connection pools are touched.

4. **Zero-PII Logging**:
   - Logs only output sanitized tokens and state metrics:
     `[CONTEXT] Merged turn 2 for session ctx_9f83... (action: DATE_ADDITION, intent: GET_EMPLOYEE_SALES)`
   - No customer names, employee codes, or balance figures appear in operational logs.

---

## 11. Storage Comparison and Deployment Blueprint

To balance development isolation with high-scale enterprise production, the architecture evaluates three storage paradigms:

| Evaluation Criterion | Option A: In-Memory `Map` (Current) | Option B: Pluggable `IContextStore` (Recommended) | Option C: Direct Database Table |
| :--- | :--- | :--- | :--- |
| **Process Isolation** | Coupled to single process | Fully decoupled via adapter | Decoupled |
| **Multi-Replica Support** | ❌ Fails on horizontal scaling | ✅ Supported via Redis adapter | ✅ Supported |
| **Restart Persistence** | ❌ Wiped on restart | ✅ Persistent if Redis/Cache used | ✅ Fully persistent |
| **Latency Overhead** | Sub-microsecond (0.1 µs) | In-memory: 0.2 µs / Redis: 1.5 ms | 15–50 ms (SQL query) |
| **Offline Testability** | ✅ 100% offline | ✅ 100% offline (uses Memory adapter) | ❌ Requires live SQL DB |
| **Vulnerability to Leaks**| ❌ No TTL in current code | ✅ Built-in sliding TTL & auto-prune| Requires cron cleanup |

### Architectural Recommendation:
Implement **Option B (`IContextStore`)**.
- In `efs-backend/chatbot/nlp-engine/`, provide the default `InMemoryContextStore` with active TTL management for unit tests and local execution.
- Provide a clean pluggable interface so the production Express application can inject a distributed cache store (such as Redis) without polluting the isolated NLP engine with external dependencies.

---

## 12. TTL, Retention, and Size Limits

To prevent resource exhaustion and stale context contamination, the context layer enforces rigid boundary limits:

```
+-----------------------------------------------------------------------------------------------+
|                                  CONTEXT RESOURCE CEILINGS                                    |
+-----------------------------------+-----------------------+-----------------------------------+
| Parameter                         | Configured Limit      | Enforcement Action                |
+-----------------------------------+-----------------------+-----------------------------------+
| Default Session TTL               | 15 Minutes (900 sec)  | Session pruned; next turn is fresh|
+-----------------------------------+-----------------------+-----------------------------------+
| Maximum Sliding TTL               | 60 Minutes (3600 sec) | Hard ceiling regardless of usage  |
+-----------------------------------+-----------------------+-----------------------------------+
| Maximum Retained Turns            | 5 Turns               | Oldest turn pruned (FIFO)         |
+-----------------------------------+-----------------------+-----------------------------------+
| Maximum Serialized Context Size   | 32 KB                 | Rejects oversized payloads        |
+-----------------------------------+-----------------------+-----------------------------------+
| Maximum Distinct Entities         | 8 Entities            | Discards oldest unreferenced item |
+-----------------------------------+-----------------------+-----------------------------------+
| Maximum Active Filters            | 6 Filters             | Prevents filter explosion         |
+-----------------------------------+-----------------------+-----------------------------------+
| Sweeper Interval (In-Memory)      | Every 60 Seconds      | Active eviction of expired keys   |
+-----------------------------------+-----------------------+-----------------------------------+
```

---

## 13. Failure and Graceful Degradation Behavior

If context retrieval or storage fails (e.g. storage timeout, corrupted JSON payload, or schema version mismatch), the context engine must **fail safe**:

```mermaid
flowchart TD
    Req["Incoming Query with Session Key"] --> Try["Fetch Context from Store"]
    Try -- Error / Timeout --> Log["Log Warning (Non-Fatal)"]
    Try -- Corrupted State --> Log
    Log --> Fresh["Fall Back to Fresh Stateless Interpretation"]
    Fresh --> Exec["Execute Standard processQuery()"]
    Exec --> Out["Return Valid Single-Turn Result"]
```

- Context failure **never** crashes query processing.
- A corrupted session automatically resets to a fresh turn without leaking error traces to the user.

---

## 14. Phase 1 Security Blockers

The three unresolved security findings from the Phase 1 audit remain explicitly acknowledged:
1. **Unvalidated `x-database` header** (tenant impersonation risk).
2. **Fail-open permission checker** (`checkPermission` fallback).
3. **Unmanaged database connection pool lifecycle**.

**Architectural Shielding**:
The Phase 5.3 Context Architecture maintains absolute decoupling from these legacy vulnerabilities:
- The context engine accepts pre-validated tokens and hashes.
- It never touches the `x-database` header.
- It never touches SQL connection pools.
- Remediation of Phase 1 findings must remain a separate, dedicated backend task.

---

## 15. Future Phase 5.3.1 Implementation Plan

Phase 5.3.1 will implement this blueprint strictly within `efs-backend/chatbot/nlp-engine/core/context/`:

```
Milestone 1: Context Schema & In-Memory Store
├── core/context/context-schema.js        (JSON schema, defaults, versioning)
└── core/context/context-store.js         (IContextStore, InMemoryContextStore with TTL)

Milestone 2: Multilingual Reference Lexicon & Classification
├── core/context/context-language.js      (English/Tamil/Tanglish reference lexicon)
└── core/context/context-resolver.js      (12-class follow-up categorization engine)

Milestone 3: AST Merge & Conflict Resolution Engine
├── core/context/context-merger.js        (Deterministic AST merger across 12 classes)
└── core/context/context-validator.js     (Double-gate validation and rollback logic)

Milestone 4: Orchestrator & Integration
├── core/context/context-manager.js       (Public manager interface)
└── index.js                              (Optional context hook in processQuery)

Milestone 5: Comprehensive Test Suite & Benchmarks
└── tests/context-multi-turn.test.js      (100 planned scenario test battery)
```

---

## 16. Planned Phase 5.3.1 Test Scenarios (100 Scenarios)

The test battery for Phase 5.3.1 will execute 100 planned adversarial and functional scenarios across 10 distinct test suites:

### Suite 1: Single-Turn Baseline Preservation (10 Cases)
- `TC-001` to `TC-010`: Verify that all standard queries run completely unchanged when no session ID or context is provided (100% backward compatibility with 415 master tests).

### Suite 2: Date Refinements and Overwrites (10 Cases)
- `TC-011`: Turn 1: *"Show Priya sales"* -> Turn 2: *"Last month"* (Date addition).
- `TC-012`: Turn 1: *"Show Arun sales this month"* -> Turn 2: *"Previous month"* (Date replacement).
- `TC-013`: Turn 1: *"Customer balance"* -> Turn 2: *"For yesterday"* (Date addition to balance).
- `TC-014`: Turn 1: *"Stock of treadmill"* -> Turn 2: *"Today"* (Valid temporal filter).
- `TC-015`: Turn 1: *"Sales of Vinoth"* -> Turn 2: *"Financial year 2025"* (Fiscal year addition).
- `TC-016`: Turn 1: *"Priya sales in Q1"* -> Turn 2: *"Q2"* (Quarter overwrite).
- `TC-017`: Turn 1: *"Arun sales"* -> Turn 2: *"In 2026"* (Year addition).
- `TC-018`: Turn 1: *"Balance for Skale Fitness"* -> Turn 2: *"This month"* (Date refinement).
- `TC-019`: Turn 1: *"Stock level"* -> Turn 2: *"As of yesterday"* (Date addition).
- `TC-020`: Turn 1: *"Sales for EMP-102"* -> Turn 2: *"Last week"* (Date addition).

### Suite 3: Entity Swaps & Replacements (10 Cases)
- `TC-021`: Turn 1: *"Show Priya's sales last month"* -> Turn 2: *"Show Arun instead"* (Employee replacement).
- `TC-022`: Turn 1: *"Show Priya's sales"* -> Turn 2: *"What about Mohammed?"* (Employee replacement).
- `TC-023`: Turn 1: *"Balance for Skale Fitness"* -> Turn 2: *"What about Theva Enterprises?"* (Customer replacement).
- `TC-024`: Turn 1: *"Stock for treadmill in Chennai"* -> Turn 2: *"What about dumbbell?"* (Product replacement).
- `TC-025`: Turn 1: *"Arun sales"* -> Turn 2: *"Switch to EMP-504"* (Code replacement).
- `TC-026`: Turn 1: *"Balance of C8604"* -> Turn 2: *"Check C1002 instead"* (Customer code replacement).
- `TC-027`: Turn 1: *"Vinoth sales this month"* -> Turn 2: *"Deepa"* (Elliptical name replacement).
- `TC-028`: Turn 1: *"Sales of Suresh"* -> Turn 2: *"Karthik instead"* (Employee replacement).
- `TC-029`: Turn 1: *"Treadmill stock"* -> Turn 2: *"Elliptical"* (Product swap).
- `TC-030`: Turn 1: *"Sales achieved by Rajesh"* -> Turn 2: *"How about Meena?"* (Employee swap).

### Suite 4: Comparative Extensions (10 Cases)
- `TC-031`: Turn 1: *"Priya sales last month"* -> Turn 2: *"Compare with previous month"* (Period comparison).
- `TC-032`: Turn 1: *"Arun sales in May"* -> Turn 2: *"Compare with April"* (Explicit month comparison).
- `TC-033`: Turn 1: *"Sales this year"* -> Turn 2: *"Versus last year"* (Year comparison).
- `TC-034`: Turn 1: *"Vinoth sales Q2"* -> Turn 2: *"Compare with Q1"* (Quarter comparison).
- `TC-035`: Turn 1: *"Stock of treadmill"* -> Turn 2: *"Compare with last month"* (Inventory trend comparison).
- `TC-036`: Turn 1: *"Customer balance today"* -> Turn 2: *"Compare with last week"* (Balance trend).
- `TC-037`: Turn 1: *"Suresh sales in June"* -> Turn 2: *"Compared to May"* (Comparison addition).
- `TC-038`: Turn 1: *"Deepa turnover this month"* -> Turn 2: *"Compare with target"* (Target comparison check).
- `TC-039`: Turn 1: *"Arun sales"* -> Turn 2: *"Compare with previous period"* (Relative period comparison).
- `TC-040`: Turn 1: *"Priya sales last month"* -> Turn 2: *"Versus same month last year"* (YoY comparison).

### Suite 5: Filter Additions & Removals (10 Cases)
- `TC-041`: Turn 1: *"Stock available for treadmill"* -> Turn 2: *"Only warehouse 8"* (Warehouse filter addition).
- `TC-042`: Turn 1: *"Treadmill stock in warehouse 8"* -> Turn 2: *"All warehouses"* (Filter removal).
- `TC-043`: Turn 1: *"Show customer balance"* -> Turn 2: *"Only overdue balances"* (Status filter addition).
- `TC-044`: Turn 1: *"Priya sales last month"* -> Turn 2: *"In Chennai branch"* (Branch filter addition).
- `TC-045`: Turn 1: *"Sales in Chennai branch"* -> Turn 2: *"Across all branches"* (Branch filter removal).
- `TC-046`: Turn 1: *"Stock in WH-01"* -> Turn 2: *"Switch to WH-02"* (Warehouse filter replacement).
- `TC-047`: Turn 1: *"Customer balances"* -> Turn 2: *"Above 50000"* (Amount filter addition).
- `TC-048`: Turn 1: *"Balances above 50000"* -> Turn 2: *"Remove amount limit"* (Amount filter removal).
- `TC-049`: Turn 1: *"Priya sales"* -> Turn 2: *"Only treadmill units"* (Product constraint addition).
- `TC-050`: Turn 1: *"Sales for treadmill"* -> Turn 2: *"All products"* (Product constraint removal).

### Suite 6: Clarification State Workflows (10 Cases)
- `TC-051`: Turn 1: *"Show employee sales"* (Assistant prompts) -> Turn 2: *"Priya"* (Slot filled).
- `TC-052`: Turn 1: *"Check customer balance"* -> Turn 2: *"Skale Fitness"* (Customer slot filled).
- `TC-053`: Turn 1: *"What is the stock level?"* -> Turn 2: *"Treadmill"* (Product slot filled).
- `TC-054`: Turn 1: *"Compare sales"* -> Turn 2: *"Previous month"* (Comparison slot filled).
- `TC-055`: Turn 1: *"Employee sales"* -> Turn 2: *"EMP-TRP"* (Code slot filled).
- `TC-056`: Turn 1: *"Show balance"* -> Turn 2: *"C8604"* (Customer code filled).
- `TC-057`: Turn 1: *"Check stock"* -> Turn 2: *"IC2021"* (Product code filled).
- `TC-058`: Turn 1: *"Clarification pending"* -> Turn 2: *"Cancel"* (Clarification cancelled).
- `TC-059`: Turn 1: *"Clarification pending"* -> Turn 2: *"gibberish 123"* (Ambiguous clarification handled).
- `TC-060`: Turn 1: *"Clarification pending"* -> Turn 2: (No response for 16 mins) (Clarification expired).

### Suite 7: Tamil Unicode Multi-Turn Dialogs (10 Cases)
- `TC-061`: Turn 1: *"பிரியாவின் விற்பனை காட்டு"* -> Turn 2: *"கடந்த மாதம்"* (Tamil date addition).
- `TC-062`: Turn 1: *"அருணின் விற்பனை இந்த மாதம்"* -> Turn 2: *"முந்தைய மாதம்"* (Tamil date replacement).
- `TC-063`: Turn 1: *"பிரியாவின் விற்பனை"* -> Turn 2: *"அருணுடையதை காட்டு"* (Tamil entity replacement).
- `TC-064`: Turn 1: *"டிரெட்மில் இருப்பு எவ்வளவு?"* -> Turn 2: *"சென்னை கிடங்கில் மட்டும்"* (Tamil warehouse filter).
- `TC-065`: Turn 1: *"ஸ்கேல் ஃபிட்னஸ் இருப்பு"* -> Turn 2: *"அதே அறிக்கை முந்தைய மாதம்"* (Tamil same report check).
- `TC-066`: Turn 1: *"விற்பனை எவ்வளவு?"* (Prompted) -> Turn 2: *"வினோத்"* (Tamil clarification response).
- `TC-067`: Turn 1: *"வாடிக்கையாளர் இருப்பு"* -> Turn 2: *"C8604"* (Tamil customer code response).
- `TC-068`: Turn 1: *"டம்பல் இருப்பு"* -> Turn 2: *"சென்னை கிடங்கு"* (Tamil location refinement).
- `TC-069`: Turn 1: *"அருணின் விற்பனை"* -> Turn 2: *"வேண்டாம் ரத்து செய்"* (Tamil cancellation).
- `TC-070`: Turn 1: *"பிரியா விற்பனை"* -> Turn 2: *"முந்தைய மாதத்துடன் ஒப்பிடு"* (Tamil comparative extension).

### Suite 8: Tanglish & Mixed Multi-Turn Dialogs (10 Cases)
- `TC-071`: Turn 1: *"Priya oda sales evvalavu?"* -> Turn 2: *"pona month"* (Tanglish date addition).
- `TC-072`: Turn 1: *"Arun sales last month"* -> Turn 2: *"previous month oda compare pannu"* (Tanglish comparison).
- `TC-073`: Turn 1: *"Priya sales kaatu"* -> Turn 2: *"Arun ah kaatu"* (Tanglish entity swap).
- `TC-074`: Turn 1: *"treadmill stock evlo?"* -> Turn 2: *"Chennai warehouse la mattum"* (Tanglish filter addition).
- `TC-075`: Turn 1: *"customer balance enna?"* -> Turn 2: *"Skale Fitness oda balance"* (Tanglish customer specification).
- `TC-076`: Turn 1: *"Arun oda sales"* -> Turn 2: *"adhe report May month ku kaatu"* (Tanglish demonstrative month swap).
- `TC-077`: Turn 1: *"sales details venum"* -> Turn 2: *"Vinoth oda sales"* (Tanglish clarification answer).
- `TC-078`: Turn 1: *"Priya sales last month"* -> Turn 2: *"Arun instead kaatu"* (Mixed entity replacement).
- `TC-079`: Turn 1: *"Stock level kaatu"* -> Turn 2: *"Treadmill mattum"* (Tanglish product refinement).
- `TC-080`: Turn 1: *"Balance evlo?"* -> Turn 2: *"vendam cancel pannu"* (Tanglish cancel).

### Suite 9: Intent Reset and Disambiguation (10 Cases)
- `TC-081`: Turn 1: *"Show Priya's sales last month"* -> Turn 2: *"Now show customer outstanding balance"* (Explicit reset).
- `TC-082`: Turn 1: *"Treadmill stock in Chennai"* -> Turn 2: *"Check sales for Arun"* (Intent reset).
- `TC-083`: Turn 1: *"Customer balance for Skale Fitness"* -> Turn 2: *"What is the stock level of dumbbell?"* (Intent reset).
- `TC-084`: Turn 1: *"Priya sales"* -> Turn 2: *"Last one"* (Ambiguous follow-up rejected).
- `TC-085`: Turn 1: *"Arun sales"* -> Turn 2: *"That thing"* (Ambiguous pronoun rejected).
- `TC-086`: Turn 1: *"Stock level"* -> Turn 2: *"Same for that"* (Ambiguous demonstrative rejected).
- `TC-087`: Turn 1: *"Priya sales last month"* -> Turn 2: *"Compare all branches across India"* (Unsupported scope rejection).
- `TC-088`: Turn 1: *"Arun sales"* -> Turn 2: *"Show company-wide sales turnover"* (Company scope rejection).
- `TC-089`: Turn 1: *"Show balance"* -> Turn 2: *"Who wrote Hamlet?"* (Out-of-scope reset).
- `TC-090`: Turn 1: *"Priya sales"* -> Turn 2: *"What is the weather?"* (Out-of-scope reset).

### Suite 10: Security, Isolation, & Stress Limits (10 Cases)
- `TC-091`: Turn 1 on Tenant A -> Turn 2 on Tenant B using same client `sessionId` (Tenant isolation check: zero context leakage).
- `TC-092`: Turn 1 on User A -> Turn 2 on User B with forged session token (User isolation check: rejection).
- `TC-093`: Entity state integrity test across 5 turns (All entities strictly retain `resolutionStatus: "UNRESOLVED"`, `resolvedId: null`).
- `TC-094`: 6th turn eviction test (Turn 1 correctly purged from context history).
- `TC-095`: Context TTL expiration test (Turn 2 executed after 901 seconds starts fresh).
- `TC-096`: Malformed context injection test (Corrupted JSON in store gracefully falls back to stateless interpretation).
- `TC-097`: Schema version incompatibility test (Old schema version rejected; fresh turn initialized).
- `TC-098`: Oversized payload rejection test (>32KB context payload safely rejected).
- `TC-099`: Rapid sequential turn test (10 rapid turns processed without state race or corruption).
- `TC-100`: End-to-end multi-turn benchmark (Average latency per contextual turn remains < 300 µs).

---

## 17. Risks and Limitations

1. **High Linguistic Ambiguity in Elliptical Expressions**:
   - Single-word follow-ups (e.g. *"Chennai"*) can represent either a customer, a branch, or a warehouse. The context resolver must check the active schema's `allowedEntityTypes` to disambiguate rather than guessing.
2. **State Drift Over Prolonged Conversations**:
   - In conversations exceeding 5 turns, accumulated filters can inadvertently contradict new inputs. Enforcing a 5-turn FIFO cap and explicit reset keywords mitigates this risk.
3. **Out-of-Order Concurrent Requests**:
   - If a client fires two follow-ups simultaneously, race conditions in a distributed cache could corrupt turn ordering. Monotonically increasing `turnId` checks must reject stale updates.

---

## 18. Recommended Implementation Sequence for Phase 5.3.1

```
Step 1: Create `core/context/context-schema.js` and `core/context/context-store.js`.
Step 2: Create `core/context/context-language.js` (Multilingual reference lexicon).
Step 3: Create `core/context/context-resolver.js` (12-category classifier).
Step 4: Create `core/context/context-merger.js` and `core/context/context-validator.js`.
Step 5: Create `core/context/context-manager.js` and expose via `index.js`.
Step 6: Implement and execute the 100-scenario test battery (`tests/context-multi-turn.test.js`).
Step 7: Verify all 415 master regression tests remain 100% passing.
Step 8: Perform multi-turn performance benchmarking.
```

---

## 19. Final Readiness Decision

```
================================================================================
FINAL READINESS DECISION: PASS
================================================================================
```

### Justification:
- The legacy memory implementation has been thoroughly audited and its architectural vulnerabilities documented.
- The 12-class AST merge algorithm, multilingual follow-up lexicon, and clarification finite state machine are deterministically specified.
- Session isolation, cryptographic key derivation, bounded memory limits, and atomic rollback guarantees are established.
- Offline entity safety (`resolutionStatus: "UNRESOLVED"`, `resolvedId: null`) is strictly maintained without live database dependencies.
- The design is ready for immediate, controlled implementation in Phase 5.3.1.

---

*Blueprint prepared by Antigravity Agent, Google DeepMind Advanced Agentic Coding.*

