# Nexora ERP Chatbot – Developer Guide

## 1. Introduction

The Nexora ERP Chatbot is an intelligent assistant developed to help users get information from the ERP system by asking questions in normal language.

Instead of opening different ERP screens and searching manually, users can ask questions such as:

- What is today's sales value?
- Show yesterday's purchase details.
- What is the current stock of an item?
- Show customer outstanding.
- How many sales orders are pending?

The chatbot understands the question, identifies the required information, checks the user's permissions and retrieves the actual data from the ERP database.

---

## 2. Does Our Chatbot Have Its Own LLM?

No. We have not developed our own Large Language Model (LLM) like ChatGPT or Gemini.

Our chatbot has its own ERP-specific processing logic and NLU system.

We have also integrated an optional OpenAI GPT-4o-mini API connection.

This means:

- Our chatbot logic and ERP understanding are developed within our project.
- OpenAI can optionally help interpret user questions.
- The chatbot can also work using its local NLU without OpenAI.
- OpenAI API usage is not the same as using the free ChatGPT application. API usage may involve charges.

**In simple terms:** We developed our own ERP chatbot, but we did not create our own ChatGPT-like LLM.

---

## 3. What Is NLU and Why Do We Need It?

NLU stands for Natural Language Understanding.

It is the part of the chatbot that understands what a user means when they enter a question.

For example, a user might ask:

- Yesterday sales value?
- What was yesterday's revenue?
- Show me the sale amount for yesterday.
- Netru sales evlo?

Although the wording is different, the user is asking for the same information.

Our NLU processes the question and identifies the required ERP operation.

It handles:

- Spelling mistakes and typing variations.
- Different words with similar meanings.
- ERP keywords.
- User intentions (intents).
- Dates and date ranges.
- Customer, supplier, employee and item names.
- Follow-up questions based on previous conversations.

---

## 4. Where Is Our NLU Located?

The main production NLU is available inside:

`efs-backend/chatbot/nlu-core/`

Important files:

| File | Responsibility |
|---|---|
| `index.js` | Main entry point of the NLU. Controls the question-understanding process. |
| `normalizer.js` | Cleans the question and handles supported spelling variations. |
| `dateResolver.js` | Understands dates such as today, yesterday and last month. |
| `keywordFallback.js` | Identifies ERP requests using keywords and predefined rules. |
| `messageRouter.js` | Handles greetings, help messages and general conversations. |
| `intentRegistry.js` | Defines the supported chatbot intents. |
| `entityResolver.js` | Identifies customers, suppliers, employees and items. |
| `memory.js` | Maintains conversation context for follow-up questions. |
| `specValidator.js` | Checks whether the identified request is valid and supported. |
| `specCompiler.js` | Converts the understood request into an ERP execution request. |

Other ERP-related language resources, keywords and synonyms are maintained under:

`efs-backend/chatbot/domain-packs/energy-fitness/`

---

## 5. How Does the Chatbot Understand a Question?

Let's take this example:

**User question:** "Show yesterday's sales value."

The chatbot processes it in the following order:

1. **Receive the question:** The Angular frontend sends the question to the backend.
2. **Normalize the question:** The NLU cleans the text and handles supported spelling variations.
3. **Understand the intent:** It identifies that the user wants sales information.
4. **Understand the date:** It identifies yesterday as the requested date.
5. **Prepare the request:** It creates a structured request containing the sales operation and date range.
6. **Validate the request:** It checks whether the requested operation is supported.
7. **Check permissions:** The backend verifies whether the logged-in user has access to the required ERP screen.
8. **Retrieve ERP data:** The appropriate backend handler executes an authorized database query.
9. **Display the answer:** The backend returns the result, and the Angular chatbot displays it.

### Flow Diagram – Question Understanding Process

```mermaid
flowchart TD
    A["User enters a question"] --> B["Angular Chatbot Frontend"]
    B --> C["Node.js / Express Backend"]
    C --> D["Authentication and Chatbot Access Check"]
    D --> E["Production NLU Engine"]

    E --> F["Normalize Question"]
    F --> G["Resolve Follow-up Context"]
    G --> H["Understand Intent, Date and Entities"]

    H --> I{"How is the request interpreted?"}

    I -->|"Local rules"| J["Keyword and Rule-Based Processing"]
    I -->|"LLM enabled and applicable"| K["Optional OpenAI GPT-4o-mini API"]

    J --> L["Structured Request / Specification"]
    K --> L

    L --> M["Validate Specification"]
    M --> N["Screen-Level Permission Check"]
    N --> O["ERP Backend Handler"]
    O --> P["Retrieve Authorized ERP Data"]
    P --> Q["Prepare Chatbot Response"]
    Q --> R["Display Answer in Angular"]

```

### How Does the Optional LLM Fit into This Process?

The LLM is not the entire chatbot. It is an optional component used during question interpretation.

The project supports these modes:

| Mode | Behaviour |
|---|---|
| `off` | Uses local NLU processing without the optional LLM. |
| `fallback` | Uses local processing as the primary approach, with optional LLM fallback. |
| `primary` | Uses the LLM as the primary specification extraction approach. |

The code report identifies `fallback` as the default mode. Actual LLM usage depends on the deployed environment configuration and API key.

**Important:** Even when an LLM helps interpret a question, the resulting specification must still pass validation and backend permission checks before ERP data is retrieved.

---

## 6. Does Our Project Have a Separate ML Model?

Yes. Apart from the production NLU, we have another system called the NLP Engine.

Its location is:

`efs-backend/chatbot/nlp-engine/`

This engine contains a locally trained Machine Learning model that classifies user intentions.

It also contains language processing resources for English, Tamil and Tanglish.

Important folders:

| Folder | Purpose |
|---|---|
| `core/` | Intent classification and text processing logic. |
| `dictionaries/` | ERP vocabulary, Tamil and Tanglish words and other language resources. |
| `datasets/` | Example questions used for model training and evaluation. |
| `models/` | Saved trained model files. |
| `training/` | Scripts and logic used to train the model. |

**Important:** This separate ML engine is currently used in non-production shadow mode according to the code audit. It is not currently responsible for answering normal production chatbot questions.

### Flow Diagram – Separate ML Engine

```mermaid
flowchart TD
    A["Incoming Chatbot Question"] --> B["Production Chatbot Pipeline"]
    B --> C["Production NLU Processes Question"]
    C --> D["Production Response Returned to User"]

    C -.-> E{"Shadow Mode Enabled?"}
    E -->|"Yes, in non-production"| F["Shadow Runner"]
    E -->|"No"| G["ML Shadow Processing Not Started"]

    F --> H["Local Intent Classifier"]
    H --> I["Compare / Record Classification Results"]
    I --> J["Shadow Evaluation"]

    D --> K["Normal Production Chatbot Response"]
```

The shadow engine operates separately from the normal production response path. According to the code audit, it does not execute ERP database queries or change the answer returned to the user.

---

## 7. Where Does the Chatbot Get Its Answers?

The chatbot retrieves actual business information from the Nexora ERP SQL Server database.

It does not simply depend on a fixed collection of answers.

For example, when a user asks for today's sales value:

1. NLU identifies the sales request.
2. The backend checks the user's sales screen permission.
3. The sales handler retrieves the relevant records from SQL Server.
4. The backend calculates or formats the required result.
5. The chatbot displays the answer.

The project uses predefined backend handlers, parameterized database queries and existing stored procedures where applicable.

The chatbot is designed to retrieve data only through approved read-only operations.

### Flow Diagram – ERP Data Retrieval

```mermaid
flowchart TD
    A["User asks for ERP information"] --> B["NLU identifies the required operation"]
    B --> C["Specification Validation"]
    C --> D["Identify Required ERP Screen"]
    D --> E["Check User Screen-Level Permission"]

    E --> F{"Does the user have permission?"}

    F -->|"No"| G["Return Permission Denied Response"]
    F -->|"Yes"| H["Select Appropriate ERP Handler"]

    H --> I["Execute Parameterized Read-Only Query"]
    I --> J["SQL Server Database"]
    J --> K["Retrieve Actual ERP Records"]
    K --> L["Calculate / Format Result"]
    L --> M["Return Response to Chatbot"]

    G --> N["Display Access Denied Message"]
    M --> O["Display ERP Answer"]
```

This permission check ensures that chatbot access does not automatically grant access to every ERP module or screen.

---

## 8. Does It Remember Previous Questions?

Yes. The chatbot has a conversation memory system.

For example:

**First question:** Show yesterday's sales value.

**Second question:** What about last week?

The chatbot uses the previous question's context to understand that the user is still asking about sales, but wants a different period.

The conversation memory is handled by:

`efs-backend/chatbot/memory.js`

Conversation information is also stored in the database through:

`efs-backend/chatbot/conversationStorage.js`

### Flow Diagram – Follow-Up Questions

```mermaid
flowchart TD
    A["User asks the first question"] --> B["NLU identifies intent, entity and date"]
    B --> C["Store Conversation Context"]
    C --> D["User asks a follow-up question"]
    D --> E["Conversation Memory Checks Previous Context"]
    E --> F["Resolve Missing Information"]
    F --> G["Prepare Updated Request"]
    G --> H["Validate and Check Permissions"]
    H --> I["Retrieve Required ERP Data"]
    I --> J["Return Follow-Up Answer"]
```

---

## 9. Simple Architecture Overview

The chatbot works through the following components:

**Angular Frontend**
- Accepts the user's question.
- Displays the chatbot response.

↓

**Node.js / Express Backend**
- Receives the request.
- Validates authentication and chatbot access.

↓

**Production NLU**
- Understands the question.
- Identifies intent, dates and entities.
- Uses conversation context.
- Can optionally use OpenAI for question interpretation.

↓

**Permission Checking**
- Checks whether the user can access the requested ERP screen.

↓

**ERP Backend Handlers**
- Selects the correct business operation.
- Executes the approved database logic.

↓

**SQL Server**
- Retrieves the actual ERP information.

↓

**Chatbot Response**
- Returns the result to the Angular frontend.

### Complete End-to-End Architecture Diagram

```mermaid
flowchart TD
    A["User"] --> B["Angular Chatbot UI"]
    B --> C["Express Chatbot API"]
    C --> D["Authentication and Chatbot Access"]
    D --> E["Chatbot Controller"]

    E --> F["Production NLU"]

    F --> F1["Text Normalization"]
    F --> F2["Intent and Entity Identification"]
    F --> F3["Date Resolution"]
    F --> F4["Conversation Memory"]
    F --> F5["Local Rules / Optional OpenAI LLM"]

    F1 --> G["Structured Specification"]
    F2 --> G
    F3 --> G
    F4 --> G
    F5 --> G

    G --> H["Specification Validation"]
    H --> I["Screen-Level RBAC"]
    I --> J["ERP Backend Handlers"]
    J --> K["Parameterized Read-Only Queries"]
    K --> L[("SQL Server Database")]
    L --> M["Process and Format ERP Result"]
    M --> N["Chatbot Response"]
    N --> B

    E -.-> O["Non-Production Shadow Runner"]
    O -.-> P["Separate Local ML / NLP Engine"]
```

---

## 10. Final Summary for Developers

| Question | Answer |
|---|---|
| Have we created our own LLM? | No. |
| Have we developed our own NLU? | Yes. |
| Where is the production NLU? | `efs-backend/chatbot/nlu-core/` |
| Do we use OpenAI? | Optional GPT-4o-mini API integration. |
| Does the chatbot completely depend on OpenAI? | No. It can use local NLU processing. |
| Do we have a separate ML model? | Yes, inside `nlp-engine/`. |
| Is that ML model used for normal production answers? | No, currently shadow mode only. |
| Where are the training datasets? | `nlp-engine/datasets/` |
| Where are the trained models? | `nlp-engine/models/` |
| Where does the actual ERP data come from? | SQL Server through backend handlers. |

### Conclusion

The Nexora ERP Chatbot is an ERP-specific chatbot developed using Angular, Node.js, Express and SQL Server.

Its main question-understanding system is our own Production NLU. It uses local rules, keywords, synonyms, date processing and conversation memory to understand user questions.

OpenAI GPT-4o-mini is an optional integration. We have not developed our own LLM.

We also have a separate locally trained ML-based NLP Engine, which is currently operating in non-production shadow mode.

**The main idea is simple: The NLU understands the user's question, the backend checks permissions and retrieves the actual ERP data, and the chatbot displays the answer.**