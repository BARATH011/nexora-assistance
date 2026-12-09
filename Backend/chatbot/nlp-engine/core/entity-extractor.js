/**
 * Multilingual Entity Extractor for Nexora ERP NLP Engine
 * 
 * Extracts:
 * - Customer entities (names, codes e.g. C8604, generic references)
 * - Employee entities (names e.g. Vinoth/Arun, codes e.g. EMP-TRP, Tamil inflected names)
 * - Product entities (model names, codes e.g. IC2021ELITE, descriptive mentions e.g. Dumbbell 10kg)
 * - Warehouse and Branch entities (codes and names e.g. WH-01, BR-01)
 * 
 * Distinguishes:
 * 1. Extracted mention
 * 2. Candidate entity reference
 * 3. Confirmed master-data resolution
 * 
 * Sets resolutionStatus to "UNRESOLVED" to ensure complete safety and isolation
 * from production database lookups in this phase.
 */

const entityVocabulary = require('../dictionaries/entity-vocabulary.json');
const erpVocabulary = require('../dictionaries/erp-vocabulary.json');

// Code Regex patterns
const CUSTOMER_CODE_REGEX = /\b(C\d{3,6}|CUST-[A-Za-z0-9]+)\b/i;
const EMPLOYEE_CODE_REGEX = /\b(EMP-[A-Za-z0-9]+|E\d{3,6})\b/i;
const PRODUCT_CODE_REGEX = /\b(IC\d{3,6}[A-Za-z0-9]*|ITEM-[A-Za-z0-9]+|PROD-[A-Za-z0-9]+)\b/i;
const WAREHOUSE_CODE_REGEX = /\b(WH-[A-Za-z0-9]+|GODOWN-[A-Za-z0-9]+)\b/i;
const BRANCH_CODE_REGEX = /\b(BR-[A-Za-z0-9]+)\b/i;

// Multi-word proper names: "V4 Fitness", "Theva Enterprises", "Skale Fitness"
const PROPER_NAME_REGEX = /\b[A-Z][a-zA-Z0-9]+(?:\s+[A-Z0-9][a-zA-Z0-9]*)+\b/g;

// Tamil genitive and dative inflection suffixes on proper names (e.g., வினோத்தின், அருணுக்கு, வினோத்துடைய)
const TAMIL_INFLECTION_REGEX = /([\u0B80-\u0BFF]{3,})(?:ின்|ன்|க்கு|உக்கு|உடைய|இடம்)(?:$|[\s,?.!])/;

// Known fitness & ERP product keywords
const KNOWN_PRODUCTS = [
  'treadmill', 'dumbbell', 'dumbbells', 'elliptical', 'exercise bike', 
  'bench', 'weights', 'rod', 'plates', 'cable cross'
];

const KNOWN_TAMIL_PRODUCTS = [
  'டம்பல்', 'ட்ரேட்மில்', 'பொருட்கள்', 'பொருள்'
];

/**
 * Clean surrounding punctuation from mention strings.
 */
function cleanMention(str) {
  if (!str) return null;
  return str.replace(/^[^\w\u0B80-\u0BFF]+|[^\w\u0B80-\u0BFF]+$/g, '').trim();
}

/**
 * Check if a candidate name is merely a generic business or system word
 */
function isGenericBusinessWord(str) {
  if (!str) return true;
  const lower = str.toLowerCase();
  const allVocab = [
    ...(erpVocabulary.entities || []),
    ...(erpVocabulary.metrics || []),
    ...(erpVocabulary.modifiers || []),
    'sales', 'balance', 'stock', 'orders', 'details', 'report', 'show', 'get', 'what',
    'total', 'net', 'gross', 'all', 'company', 'overall', 'entire', 'department', 'branch', 'region', 'month', 'year', 'today', 'quarter', 'wise'
  ];
  return allVocab.includes(lower);
}

const CORPORATE_SUFFIXES = /\b(?:Enterprises|Fitness|Technologies|Tech|Logistics|Solutions|Industries|Systems|Corporation|Corp|Ltd|Limited|Pvt|LLC|Inc|Holdings|Freight|Traders|Agencies|Motors|Retail|Associates|Services|Gym|Hub|Wholesale)\b/i;
const COMPANY_NOUNS = /\b(?:company|firm|organization|business|store|shop|division|branch|enterprise|corporation)\b/i;

/**
 * Check if candidate name is a company or corporate entity rather than a human individual.
 */
function isCorporateName(name) {
  if (!name) return false;
  if (CORPORATE_SUFFIXES.test(name)) return true;
  if (COMPANY_NOUNS.test(name)) return true;
  if (/\b(?:'s\s+company|'s\s+firm|'s\s+business)\b/i.test(name)) return true;
  return false;
}

const DETERMINER_REGEX = /^(?:the|a|an|this|that|these|those|each|every|any|some|our|your|their|my)\s+/i;

const GENERIC_NOUN_PHRASES = new Set([
  'customer', 'customers', 'client', 'clients', 'buyer', 'buyers',
  'sales team', 'sales rep', 'sales reps', 'sales representative', 'sales representatives',
  'sales person', 'salesperson', 'salespeople', 'sales staff', 'sales department',
  'team', 'department', 'branch', 'region', 'division', 'office', 'store', 'shop',
  'warehouse', 'godown', 'depot', 'hub', 'facility',
  'company', 'firm', 'organization', 'business', 'enterprise', 'corporation',
  'product', 'products', 'item', 'items', 'goods', 'stock', 'inventory', 'merchandise',
  'employee', 'employees', 'worker', 'workers', 'staff', 'member', 'members',
  'manager', 'managers', 'lead', 'leads', 'executive', 'executives', 'director', 'directors',
  'vendor', 'vendors', 'supplier', 'suppliers', 'dealer', 'dealers',
  'person', 'people', 'individual', 'anyone', 'everyone', 'someone', 'nobody'
]);

/**
 * Check if candidate mention is a generic noun or noun phrase (with or without determiners)
 */
function isGenericNounPhrase(str) {
  if (!str) return true;
  let s = str.trim().toLowerCase();
  
  // Strip leading determiners
  s = s.replace(DETERMINER_REGEX, '').trim();

  // Check generic business vocabulary
  if (isGenericBusinessWord(s)) return true;
  if (GENERIC_NOUN_PHRASES.has(s)) return true;

  // Check product keywords
  if (KNOWN_PRODUCTS.includes(s) || KNOWN_TAMIL_PRODUCTS.includes(s)) return true;

  // Check if every individual word in the phrase is a generic business word
  const words = s.split(/\s+/);
  if (words.length > 1 && words.every(w => isGenericBusinessWord(w) || GENERIC_NOUN_PHRASES.has(w))) {
    return true;
  }

  return false;
}

/**
 * Extract structured ERP entities from a multilingual natural language query.
 * 
 * @param {string} text - Raw query string
 * @param {object} [context] - Optional context (detectedLanguage, tokens, protectedEntities)
 * @returns {{
 *   customer: object|null,
 *   employee: object|null,
 *   product: object|null,
 *   warehouse: object|null,
 *   branch: object|null
 * }}
 */
function extractEntities(text, context = {}) {
  const opts = context || {};
  const isEfs = !opts.domainPack || opts.domainPack.id === 'efs-erp';
  const queryText = text || '';

  // Non-EFS Domain Pack: Extract ONLY entities declared by the active domain pack
  if (!isEfs) {
    const domainResult = {};
    if (opts.domainPack && opts.domainPack.entityTypes) {
      for (const entityId of Object.keys(opts.domainPack.entityTypes)) {
        domainResult[entityId] = null;
      }

      if (!text || typeof text !== 'string') {
        return domainResult;
      }

      for (const [entityId, def] of Object.entries(opts.domainPack.entityTypes)) {
        if (domainResult[entityId]) continue;

        // Custom code regex
        if (def.codeRegex) {
          try {
            const regex = typeof def.codeRegex === 'string' ? new RegExp(def.codeRegex, 'i') : def.codeRegex;
            const codeMatch = queryText.match(regex);
            if (codeMatch) {
              domainResult[entityId] = {
                mention: codeMatch[1] || codeMatch[0],
                code: (codeMatch[1] || codeMatch[0]).toUpperCase(),
                entityType: entityId.toUpperCase(),
                source: 'DOMAIN_CODE_MATCH',
                resolutionStatus: 'UNRESOLVED',
                resolvedId: null,
                candidateMatches: []
              };
              continue;
            }
          } catch (_) {}
        }

        // Custom keywords
        if (def.keywords) {
          let found = false;
          for (const kwList of Object.values(def.keywords)) {
            if (Array.isArray(kwList)) {
              for (const kw of kwList) {
                const kwRegex = new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
                if (kwRegex.test(queryText)) {
                  domainResult[entityId] = {
                    mention: kw,
                    code: null,
                    entityType: entityId.toUpperCase(),
                    source: 'DOMAIN_KEYWORD',
                    resolutionStatus: 'UNRESOLVED',
                    resolvedId: null,
                    candidateMatches: []
                  };
                  found = true;
                  break;
                }
              }
            }
            if (found) break;
          }
        }
      }
    }
    return domainResult;
  }

  const result = {
    customer: null,
    employee: null,
    product: null,
    warehouse: null,
    branch: null,
    company: null
  };

  if (!text || typeof text !== 'string') {
    return result;
  }

  const query = text.trim();
  const queryLower = query.toLowerCase();

  // ==========================================
  // 1. EXTRACT CUSTOMER ENTITY
  // ==========================================
  // 1.1 Direct Customer Code Match: e.g. "C8604"
  const custCodeMatch = query.match(CUSTOMER_CODE_REGEX);
  if (custCodeMatch) {
    result.customer = {
      mention: custCodeMatch[1],
      code: custCodeMatch[1].toUpperCase(),
      entityType: 'CUSTOMER',
      source: 'CODE_MATCH',
      resolutionStatus: 'UNRESOLVED'
    };
  }

  // 1.2 Customer Multi-word Proper Name: e.g. "V4 Fitness customer balance", "Theva Enterprises oda balance", "Apex Logistics India Private Limited owe us"
  if (!result.customer) {
    const properNames = query.match(PROPER_NAME_REGEX);
    if (properNames) {
      for (const name of properNames) {
        if (!isGenericBusinessWord(name)) {
          // Check if followed by or associated with customer keywords or balance
          const nameIndex = queryLower.indexOf(name.toLowerCase());
          const remainingText = queryLower.slice(nameIndex + name.length);
          const precedingText = queryLower.slice(0, nameIndex);

          const isCustomerContext = 
            /\b(?:customer|balance|vaadikkaiyaalar|outstanding|client|dues?|owe|owes|owing|receivable)\b/i.test(remainingText) ||
            /\b(?:customer|balance|vaadikkaiyaalar|outstanding|client|dues?|owe|owes|owing|receivable)\b/i.test(precedingText) ||
            /(?:வாடிக்கையாளர்|நிலுவை|கணக்கு|பாக்கி|இருப்பு)/.test(remainingText) ||
            /(?:வாடிக்கையாளர்|நிலுவை|கணக்கு|பாக்கி|இருப்பு)/.test(precedingText);

          const isProductContext = 
            /\b(?:stock|available|unit|pieces?|model|treadmill|dumbbell)\b/i.test(remainingText) ||
            /\b(?:stock|available|unit|pieces?|model|treadmill|dumbbell)\b/i.test(precedingText);

          if (isCustomerContext && !isProductContext) {
            result.customer = {
              mention: cleanMention(name),
              code: null,
              entityType: 'CUSTOMER',
              source: 'PROPER_NAME',
              resolutionStatus: 'UNRESOLVED'
            };
            break;
          }
        }
      }
    }
  }

  // 1.2b Tamil Corporate Customer Name: e.g. "அபெக்ஸ் லாஜிஸ்டிக்ஸ் வாடிக்கையாளர் கணக்கு நிலுவை என்ன?"
  if (!result.customer) {
    const tamilCorpMatch = query.match(/([\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+)*\s+(?:லாஜிஸ்டிக்ஸ்|என்டர்பிரைசஸ்|எண்டர்பிரைசஸ்|பிரைவேட்\s+லிமிடெட்|லிமிடெட்|சொல்யூஷன்ஸ்|டெக்னாலஜிஸ்|ஃபிட்னஸ்|இண்டஸ்ட்ரீஸ்|நிறுவனம்|நிறுவனத்தின்))(?=$|[\s,?.!])/u);
    if (tamilCorpMatch) {
      result.customer = {
        mention: cleanMention(tamilCorpMatch[1]),
        code: null,
        entityType: 'CUSTOMER',
        source: 'TAMIL_CORPORATE_NAME',
        resolutionStatus: 'UNRESOLVED'
      };
    }
  }

  // 1.3 Generic Customer Mention: e.g. "Customer outstanding ...", "வாடிக்கையாளர் இருப்பு காட்டுங்கள்"
  if (!result.customer) {
    if (query.includes('வாடிக்கையாளர்')) {
      result.customer = {
        mention: 'வாடிக்கையாளர்',
        code: null,
        entityType: 'CUSTOMER',
        source: 'GENERIC_MENTION',
        resolutionStatus: 'UNRESOLVED'
      };
    } else if (/\b(?:customers?|clients?)\b/i.test(query)) {
      const m = query.match(/\b(customers?|clients?)\b/i);
      result.customer = {
        mention: m[0],
        code: null,
        entityType: 'CUSTOMER',
        source: 'GENERIC_MENTION',
        resolutionStatus: 'UNRESOLVED'
      };
    }
  }

  // ==========================================
  // 1.5 EXTRACT COMPANY ENTITY (Corporate Possessives / Ownership - BUG-5.2-02)
  // ==========================================
  if (!result.company) {
    const corpPossMatch = query.match(/\b([A-Z][a-zA-Z0-9]+'s\s+(?:company|firm|business|organization|enterprise))\b/i) ||
                          query.match(/\b((?:the\s+)?(?:company|firm|business|organization|enterprise)\s+owned\s+by\s+[A-Z][a-z]+)\b/i);
    if (corpPossMatch) {
      result.company = {
        mention: cleanMention(corpPossMatch[1]),
        code: null,
        entityType: 'COMPANY',
        source: 'CORPORATE_POSSESSIVE',
        resolutionStatus: 'UNRESOLVED'
      };
    }
  }

  // Helper: check if a candidate employee name is actually the owner of a detected corporate possessive
  function isCorporateOwner(mention) {
    if (!result.company || !result.company.mention || !mention) return false;
    const ownerName = result.company.mention.split(/['\s]/)[0].toLowerCase();
    return ownerName === mention.toLowerCase();
  }

  // ==========================================
  // 2. EXTRACT EMPLOYEE ENTITY
  // ==========================================
  // 2.1 Direct Employee Code Match: e.g. "EMP-TRP" or "E042"
  const empCodeMatch = query.match(EMPLOYEE_CODE_REGEX);
  if (empCodeMatch) {
    result.employee = {
      mention: empCodeMatch[1],
      code: empCodeMatch[1].toUpperCase(),
      entityType: 'EMPLOYEE',
      source: 'CODE_MATCH',
      resolutionStatus: 'UNRESOLVED'
    };
  }

  // 2.2 Tanglish possessive pattern: "<Name> oda sales" or "<Name> sales"
  if (!result.employee) {
    const nameParticleMatch = query.match(/\b([A-Z][a-zA-Z]+)\s+(?:oda|udaya|aala)\s+(?:sales|target|invoiced|performance)/i);
    if (nameParticleMatch && !isGenericNounPhrase(nameParticleMatch[1]) && !isCorporateOwner(nameParticleMatch[1])) {
      result.employee = {
        mention: cleanMention(nameParticleMatch[1]),
        code: null,
        entityType: 'EMPLOYEE',
        source: 'NAME_WITH_PARTICLE',
        resolutionStatus: 'UNRESOLVED'
      };
    }
  }

  // 2.3 English Name before sales or possessive sales: e.g. "Arun sales this month", "Show Vinoth employee sales", "What is Priya's total sales?"
  if (!result.employee) {
    const enNameMatch = query.match(/(?:show\s+)?(?<!-)\b([A-Z][a-z]+)(?:'s)?\s+(?:employee\s+)?(?:total\s+)?(?:sales|performance|target|turnover|achievement)\b/);
    if (enNameMatch && !isGenericNounPhrase(enNameMatch[1]) && !isCorporateOwner(enNameMatch[1])) {
      result.employee = {
        mention: cleanMention(enNameMatch[1]),
        code: null,
        entityType: 'EMPLOYEE',
        source: 'CONTEXTUAL_ROLE',
        resolutionStatus: 'UNRESOLVED'
      };
    }
  }

  // 2.3b English Name in agentive sales context: e.g. "Total sales achieved by Arun this financial year", "sales made by Vinoth"
  if (!result.employee) {
    const agentiveMatch = query.match(/(?<!-)\b(?:sales|performance|target|turnover|achievement)\s+(?:achieved|made|done|generated|booked|closed)?\s*(?:by|for|of)\s+([A-Z][a-z]+)\b/);
    if (agentiveMatch && !isGenericNounPhrase(agentiveMatch[1]) && !isCorporateOwner(agentiveMatch[1])) {
      result.employee = {
        mention: cleanMention(agentiveMatch[1]),
        code: null,
        entityType: 'EMPLOYEE',
        source: 'CONTEXTUAL_ROLE',
        resolutionStatus: 'UNRESOLVED'
      };
    }
  }

  // 2.3c English verbal predicate pattern: e.g. "did Priya sell", "how much did Arun sell", "has Suresh sold", "Did Theva Enterprises sell?", "Did Arun's company sell more?"
  if (!result.employee) {
    const verbalMatch = query.match(/(?:(?:\b[Dd]id\b|\b[Hh]as\b|\b[Cc]an\b|\b[Ww]ill\b)|(?:\b[Hh]ow\s+much\s+(?:did|has)\b))\s+([A-Z][a-zA-Z0-9]*(?:'s)?(?:\s+[A-Za-z0-9]+)*?)\s+(?:sell|sold|close|closed|generate|generated|book|booked|achieve|achieved)\b/i);
    if (verbalMatch) {
      const candidateMention = cleanMention(verbalMatch[1]);
      if (candidateMention) {
        if (isGenericNounPhrase(candidateMention)) {
          // If it matches a product keyword (e.g. "did the treadmill sell?"), extract as product entity
          const strippedProduct = candidateMention.toLowerCase().replace(DETERMINER_REGEX, '').trim();
          if ((KNOWN_PRODUCTS.includes(strippedProduct) || KNOWN_TAMIL_PRODUCTS.includes(strippedProduct)) && !result.product) {
            result.product = {
              mention: candidateMention,
              code: null,
              entityType: 'PRODUCT',
              source: 'VERBAL_PREDICATE_PRODUCT',
              resolutionStatus: 'UNRESOLVED'
            };
          }
          // Generic nouns ("the customer", "a customer", "the sales team", "the warehouse", "the company", "the manager")
          // are explicitly ignored and NEVER extracted as EMPLOYEE.
        } else if (isCorporateName(candidateMention)) {
          if (/\b(?:'s\s+company|'s\s+firm|'s\s+business)\b/i.test(candidateMention) || candidateMention.toLowerCase().includes('company')) {
            if (!result.company) {
              result.company = {
                mention: candidateMention,
                code: null,
                entityType: 'COMPANY',
                source: 'VERBAL_PREDICATE_COMPANY',
                resolutionStatus: 'UNRESOLVED'
              };
            }
          } else {
            if (!result.customer) {
              result.customer = {
                mention: candidateMention,
                code: null,
                entityType: 'CUSTOMER',
                source: 'VERBAL_PREDICATE_CORPORATE',
                resolutionStatus: 'UNRESOLVED'
              };
            }
          }
        } else {
          result.employee = {
            mention: candidateMention,
            code: null,
            entityType: 'EMPLOYEE',
            source: 'CONTEXTUAL_ROLE',
            resolutionStatus: 'UNRESOLVED'
          };
        }
      }
    }
  }

function stemTamilName(word) {
  if (!word) return '';
  let w = word.replace(/^[^\u0B80-\u0BFF]+|[^\u0B80-\u0BFF]+$/g, '');
  if (w.endsWith('த்தின்')) {
    return w.slice(0, -'த்தின்'.length) + 'த்';
  }
  if (w.endsWith('த்துக்கு')) {
    return w.slice(0, -'த்துக்கு'.length) + 'த்';
  }
  if (w.endsWith('த்துடைய')) {
    return w.slice(0, -'த்துடைய'.length) + 'த்';
  }
  if (w.endsWith('வின்')) {
    return w.slice(0, -'வின்'.length);
  }
  if (w.endsWith('யின்')) {
    return w.slice(0, -'யின்'.length);
  }
  if (w.endsWith('ணின்')) {
    return w.slice(0, -'ணின்'.length) + 'ண்';
  }
  if (w.endsWith('னின்')) {
    return w.slice(0, -'னின்'.length) + 'ன்';
  }
  if (w.endsWith('லின்')) {
    return w.slice(0, -'லின்'.length) + 'ல்';
  }
  if (w.endsWith('ளின்')) {
    return w.slice(0, -'ளின்'.length) + 'ள்';
  }
  if (w.endsWith('ரின்')) {
    return w.slice(0, -'ரின்'.length) + 'ர்';
  }
  if (w.endsWith('ஷின்')) {
    return w.slice(0, -'ஷின்'.length) + 'ஷ்';
  }
  if (w.endsWith('ின்')) {
    return w.slice(0, -'ின்'.length);
  }
  if (w.endsWith('உக்கு')) {
    return w.slice(0, -'உக்கு'.length);
  }
  if (w.endsWith('உடைய')) {
    return w.slice(0, -'உடைய'.length);
  }
  return w;
}

  // 2.4 Tamil Inflected Name: e.g. "வினோத்தின் விற்பனை எவ்வளவு?", "பிரியாவின் விற்பனை அறிக்கை காட்டு", "அருணின் விற்பனை சாதனை விவரம்"
  if (!result.employee && (query.includes('விற்பனை') || query.includes('விற்பனைகள்') || query.includes('இலக்கு') || query.includes('சாதனை') || queryLower.includes('sales'))) {
    const tamilTokens = query.split(/\s+/);
    for (const token of tamilTokens) {
      if (token.includes('ின்') || token.includes('க்கு') || token.includes('உடைய') || token.includes('த்தின்') || token.includes('த்துக்கு') || token.includes('வின்') || token.includes('யின்')) {
        const cleaned = token.replace(/^[^\u0B80-\u0BFF]+|[^\u0B80-\u0BFF]+$/g, '');
        if (cleaned.length >= 4 && !cleaned.includes('விற்பனை') && !cleaned.includes('இருப்பு') && !cleaned.includes('சாதனை') && !cleaned.includes('அறிக்கை') && !cleaned.includes('விவரம்') && !cleaned.includes('விபரம்') && !cleaned.includes('நிறுவன')) {
          const stem = stemTamilName(cleaned);
          if (stem && stem !== cleaned) {
            result.employee = {
              mention: stem,
              code: null,
              entityType: 'EMPLOYEE',
              source: 'TAMIL_INFLECTION',
              resolutionStatus: 'UNRESOLVED'
            };
            break;
          }
        }
      }
    }
  }

  // 2.5 Tamil Separate Possessive Particle: e.g. "கார்த்திக் உடைய விற்பனை விவரம்", "அருண் ஓட விற்பனை"
  if (!result.employee) {
    const tamilOdaMatch = query.match(/([\u0B80-\u0BFF]+)\s+(?:உடைய|ஓட)\s+(?:விற்பனை|சாதனை|இலக்கு|செயல்திறன்|அறிக்கை|விவரம்|விபரம்)/);
    if (tamilOdaMatch && !isGenericBusinessWord(tamilOdaMatch[1])) {
      result.employee = {
        mention: cleanMention(tamilOdaMatch[1]),
        code: null,
        entityType: 'EMPLOYEE',
        source: 'NAME_WITH_PARTICLE',
        resolutionStatus: 'UNRESOLVED'
      };
    }
  }

  // ==========================================
  // 3. EXTRACT PRODUCT ENTITY
  // ==========================================
  // 3.1 Direct Product / Item Code: e.g. "IC2021ELITE" or "IC2021"
  const prodCodeMatch = query.match(PRODUCT_CODE_REGEX);
  if (prodCodeMatch) {
    result.product = {
      mention: prodCodeMatch[1],
      code: prodCodeMatch[1].toUpperCase(),
      entityType: 'PRODUCT',
      source: 'CODE_MATCH',
      resolutionStatus: 'UNRESOLVED'
    };
  }

  // 3.2 Descriptive Product Mention with Specification: e.g. "Dumbbell 10kg", "Treadmill IC2021"
  if (!result.product) {
    const descProductRegex = /\b(treadmill|dumbbell|dumbbells|elliptical|bench)\s+(\d+(?:kg|lbs|g)?|\w+\d+)\b/i;
    const descMatch = query.match(descProductRegex);
    if (descMatch) {
      result.product = {
        mention: descMatch[0],
        code: /\d+$/.test(descMatch[2]) ? descMatch[2].toUpperCase() : null,
        entityType: 'PRODUCT',
        source: 'DESCRIPTIVE_MENTION',
        resolutionStatus: 'UNRESOLVED'
      };
    }
  }

  // 3.3 Known Product Keyword: e.g. "Treadmill stock evlo?", "Show available stock of Treadmill"
  if (!result.product) {
    for (const prod of KNOWN_PRODUCTS) {
      const regex = new RegExp(`\\b${prod}\\b`, 'i');
      if (regex.test(queryLower)) {
        const originalMention = query.substr(queryLower.indexOf(prod), prod.length);
        result.product = {
          mention: originalMention,
          code: null,
          entityType: 'PRODUCT',
          source: 'CATALOG_KEYWORD',
          resolutionStatus: 'UNRESOLVED'
        };
        break;
      }
    }
  }

  // 3.4 Tamil Product Keyword: e.g. "டம்பல் இருப்பு", "இந்த product stock எவ்வளவு?"
  if (!result.product) {
    for (const tamilProd of KNOWN_TAMIL_PRODUCTS) {
      if (query.includes(tamilProd)) {
        result.product = {
          mention: tamilProd,
          code: null,
          entityType: 'PRODUCT',
          source: 'CATALOG_KEYWORD',
          resolutionStatus: 'UNRESOLVED'
        };
        break;
      }
    }
  }

  // 3.5 Generic product mention: "இந்த product stock எவ்வளவு?"
  if (!result.product && /\b(?:product|item|பொருள்)\b/i.test(query)) {
    const m = query.match(/\b(product|item|பொருள்)\b/i);
    result.product = {
      mention: m[0],
      code: null,
      entityType: 'PRODUCT',
      source: 'GENERIC_MENTION',
      resolutionStatus: 'UNRESOLVED'
    };
  }

  // 3.6 Contextual Product Mention before 'stock' or after 'stock of/for'
  if (!result.product) {
    const beforeStockMatch = query.match(/\b([A-Z][a-zA-Z0-9]+(?:\s+[A-Z][a-zA-Z0-9]+)*)\s+stock\b/i);
    if (beforeStockMatch && !isGenericBusinessWord(beforeStockMatch[1])) {
      const p = cleanMention(beforeStockMatch[1]);
      if (!/^(available|current|total|warehouse|item|product|show|check|get|units|quantity|low)$/i.test(p)) {
        result.product = {
          mention: p,
          code: null,
          entityType: 'PRODUCT',
          source: 'CONTEXTUAL_ROLE',
          resolutionStatus: 'UNRESOLVED'
        };
      }
    }
    if (!result.product) {
      const afterStockMatch = query.match(/\b(?:stock\s+(?:of|for)|availability\s+for)\s+([A-Z][a-zA-Z0-9]+(?:\s+[A-Z][a-zA-Z0-9]+)*)\b/i);
      if (afterStockMatch && !isGenericBusinessWord(afterStockMatch[1])) {
        const p = cleanMention(afterStockMatch[1]);
        if (!/^(available|current|total|warehouse|item|product|show|check|get)$/i.test(p)) {
          result.product = {
            mention: p,
            code: null,
            entityType: 'PRODUCT',
            source: 'CONTEXTUAL_ROLE',
            resolutionStatus: 'UNRESOLVED'
          };
        }
      }
    }
  }

  // ==========================================
  // 4. EXTRACT WAREHOUSE ENTITY
  // ==========================================
  const whCodeMatch = query.match(WAREHOUSE_CODE_REGEX);
  if (whCodeMatch) {
    result.warehouse = {
      mention: whCodeMatch[1],
      code: whCodeMatch[1].toUpperCase(),
      entityType: 'WAREHOUSE',
      source: 'CODE_MATCH',
      resolutionStatus: 'UNRESOLVED'
    };
  } else {
    // Check for named warehouse: e.g., "Main Warehouse", "Central Godown", "கிடங்கு"
    const whNameMatch = query.match(/\b([A-Z][a-zA-Z0-9]+\s+(?:Warehouse|Godown|Depot))\b/i);
    if (whNameMatch) {
      result.warehouse = {
        mention: cleanMention(whNameMatch[1]),
        code: null,
        entityType: 'WAREHOUSE',
        source: 'PROPER_NAME',
        resolutionStatus: 'UNRESOLVED'
      };
    } else if (/\b(?:கிடங்கு|சேமிப்புக் கிடங்கு)\b/.test(query)) {
      result.warehouse = {
        mention: 'கிடங்கு',
        code: null,
        entityType: 'WAREHOUSE',
        source: 'GENERIC_MENTION',
        resolutionStatus: 'UNRESOLVED'
      };
    }
  }

  // ==========================================
  // 5. EXTRACT BRANCH ENTITY
  // ==========================================
  const brCodeMatch = query.match(BRANCH_CODE_REGEX);
  if (brCodeMatch) {
    result.branch = {
      mention: brCodeMatch[1],
      code: brCodeMatch[1].toUpperCase(),
      entityType: 'BRANCH',
      source: 'CODE_MATCH',
      resolutionStatus: 'UNRESOLVED'
    };
  } else {
    // Check for named branch: e.g., "Madurai Branch", "Chennai Branch", "கிளை"
    const brNameMatch = query.match(/\b([A-Z][a-zA-Z0-9]+\s+Branch)\b/i);
    if (brNameMatch) {
      result.branch = {
        mention: cleanMention(brNameMatch[1]),
        code: null,
        entityType: 'BRANCH',
        source: 'PROPER_NAME',
        resolutionStatus: 'UNRESOLVED'
      };
    } else if (/\b(?:கிளை)\b/.test(query)) {
      result.branch = {
        mention: 'கிளை',
        code: null,
        entityType: 'BRANCH',
        source: 'GENERIC_MENTION',
        resolutionStatus: 'UNRESOLVED'
      };
    }
  }

  // ==========================================
  // 6. EXTRACT DOMAIN-PACK DEFINED ENTITIES (Pluggable Domain Packs)
  // ==========================================
  if (opts.domainPack && opts.domainPack.entityTypes) {
    for (const [entityId, def] of Object.entries(opts.domainPack.entityTypes)) {
      if (result[entityId]) continue;

      // 6.1 Check custom code regex
      if (def.codeRegex) {
        try {
          const regex = typeof def.codeRegex === 'string' ? new RegExp(def.codeRegex, 'i') : def.codeRegex;
          const codeMatch = queryText.match(regex);
          if (codeMatch) {
            result[entityId] = {
              mention: codeMatch[1] || codeMatch[0],
              code: (codeMatch[1] || codeMatch[0]).toUpperCase(),
              entityType: entityId.toUpperCase(),
              source: 'DOMAIN_CODE_MATCH',
              resolutionStatus: 'UNRESOLVED',
              resolvedId: null,
              candidateMatches: []
            };
            continue;
          }
        } catch (_) {}
      }

      // 6.2 Check custom keywords
      if (def.keywords) {
        let found = false;
        for (const kwList of Object.values(def.keywords)) {
          if (Array.isArray(kwList)) {
            for (const kw of kwList) {
              const kwRegex = new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
              if (kwRegex.test(queryText)) {
                if (isGenericNounPhrase(kw) || isGenericBusinessWord(kw)) {
                  continue;
                }
                result[entityId] = {
                  mention: kw,
                  code: null,
                  entityType: entityId.toUpperCase(),
                  source: 'DOMAIN_KEYWORD',
                  resolutionStatus: 'UNRESOLVED',
                  resolvedId: null,
                  candidateMatches: []
                };
                found = true;
                break;
              }
            }
          }
          if (found) break;
        }
      }
    }
  }

  return result;
}

module.exports = {
  extractEntities,
  CUSTOMER_CODE_REGEX,
  EMPLOYEE_CODE_REGEX,
  PRODUCT_CODE_REGEX,
  WAREHOUSE_CODE_REGEX,
  BRANCH_CODE_REGEX
};
