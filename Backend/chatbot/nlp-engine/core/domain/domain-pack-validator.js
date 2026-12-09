/**
 * Domain Pack Schema Validator
 * 
 * Implements strict, deterministic validation for DomainPackDefinition objects.
 * Operates purely in-memory, without mutating inputs or executing code.
 * 
 * Strict Security Guarantees:
 * 1. Prototype pollution protection (__proto__, constructor, prototype blocked).
 * 2. Circular reference rejection.
 * 3. Executable function / code block rejection.
 * 4. Maximum size and nesting depth limits.
 * 5. Deterministic, comprehensive validation error reporting.
 */

const {
  DOMAIN_LIMITS,
  DOMAIN_ID_REGEX,
  SEMVER_REGEX,
  SUPPORTED_LANGUAGES,
  STANDARD_PRIMITIVE_SLOTS
} = require('./domain-pack-contract');

const ALLOWED_ROOT_KEYS = new Set([
  'id',
  'name',
  'version',
  'engineCompatibility',
  'description',
  'supportedLanguages',
  'entityTypes',
  'intents',
  'actionScopeMatrix',
  'genericGuardWords',
  'modelArtifact',
  'temporalPreferences'
]);

/**
 * Detect circular references and maximum nesting depth.
 * Also verifies no functions or dangerous keys are present.
 */
function inspectObjectStructure(obj, maxDepth = 8) {
  const seen = new WeakSet();
  const errors = [];

  function walk(curr, depth, path) {
    if (depth > maxDepth) {
      errors.push(`Nesting depth exceeds maximum limit of ${maxDepth} at ${path}`);
      return;
    }

    if (curr === null || typeof curr !== 'object') {
      if (typeof curr === 'function') {
        errors.push(`Executable functions are forbidden in domain pack definitions at ${path}`);
      }
      return;
    }

    if (seen.has(curr)) {
      errors.push(`Circular reference detected at ${path}`);
      return;
    }
    seen.add(curr);

    const keys = Object.keys(curr);
    for (const key of keys) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        errors.push(`Forbidden prototype property "${key}" detected at ${path}`);
        continue;
      }

      const val = curr[key];
      const nextPath = path ? `${path}.${key}` : key;

      if (typeof val === 'function') {
        errors.push(`Executable functions are forbidden in domain pack definitions at ${nextPath}`);
      } else if (typeof val === 'object' && val !== null) {
        walk(val, depth + 1, nextPath);
      }
    }
  }

  walk(obj, 1, 'root');
  return errors;
}

/**
 * Strictly validate a domain pack definition.
 * 
 * @param {object} pack - Raw domain pack definition object
 * @returns {{ isValid: boolean, errors: string[] }}
 */
function validateDomainPack(pack) {
  const errors = [];

  // 1. Basic Type Checks
  if (!pack || typeof pack !== 'object' || Array.isArray(pack)) {
    return {
      isValid: false,
      errors: ['Domain pack definition must be a non-null plain object.']
    };
  }

  // 2. Structural & Safety Inspection (Nesting, Circularity, Functions, Prototype Pollution)
  const structuralErrors = inspectObjectStructure(pack);
  if (structuralErrors.length > 0) {
    errors.push(...structuralErrors);
  }

  // 3. Serialized Byte Size Check
  try {
    const bytes = Buffer.byteLength(JSON.stringify(pack), 'utf8');
    if (bytes > DOMAIN_LIMITS.MAX_PACK_BYTES) {
      errors.push(`Domain pack serialized size (${bytes} bytes) exceeds limit of ${DOMAIN_LIMITS.MAX_PACK_BYTES} bytes.`);
    }
  } catch (err) {
    errors.push(`Failed to calculate domain pack serialized size: ${err.message}`);
  }

  // 4. Unknown Root Keys Check (Strict Fail-Closed Policy)
  for (const key of Object.keys(pack)) {
    if (!ALLOWED_ROOT_KEYS.has(key)) {
      errors.push(`Unrecognized root property "${key}" is forbidden.`);
    }
  }

  // 5. Metadata Validation
  // 5.1 domainId
  if (!pack.id || typeof pack.id !== 'string') {
    errors.push('Missing required property "id" (must be non-empty string).');
  } else {
    if (pack.id.length > DOMAIN_LIMITS.MAX_DOMAIN_ID_LENGTH) {
      errors.push(`Property "id" exceeds maximum length of ${DOMAIN_LIMITS.MAX_DOMAIN_ID_LENGTH} characters.`);
    }
    if (!DOMAIN_ID_REGEX.test(pack.id)) {
      errors.push(`Property "id" ("${pack.id}") is invalid. Must be lowercase alphanumeric with optional single hyphens.`);
    }
  }

  // 5.2 displayName / name
  if (!pack.name || typeof pack.name !== 'string' || pack.name.trim().length === 0) {
    errors.push('Missing required property "name" (must be non-empty string).');
  } else if (pack.name.length > DOMAIN_LIMITS.MAX_DISPLAY_NAME_LENGTH) {
    errors.push(`Property "name" exceeds maximum length of ${DOMAIN_LIMITS.MAX_DISPLAY_NAME_LENGTH} characters.`);
  }

  // 5.3 version
  if (!pack.version || typeof pack.version !== 'string') {
    errors.push('Missing required property "version" (must be valid SemVer string).');
  } else if (!SEMVER_REGEX.test(pack.version)) {
    errors.push(`Property "version" ("${pack.version}") must follow semantic versioning (e.g., "1.0.0").`);
  }

  // 5.4 description (optional)
  if (pack.description !== undefined) {
    if (typeof pack.description !== 'string') {
      errors.push('Optional property "description" must be a string.');
    } else if (pack.description.length > DOMAIN_LIMITS.MAX_DESCRIPTION_LENGTH) {
      errors.push(`Property "description" exceeds maximum length of ${DOMAIN_LIMITS.MAX_DESCRIPTION_LENGTH} characters.`);
    }
  }

  // 6. Language Support Validation
  if (!Array.isArray(pack.supportedLanguages) || pack.supportedLanguages.length === 0) {
    errors.push('Missing required property "supportedLanguages" (must be non-empty array).');
  } else {
    const langSet = new Set(SUPPORTED_LANGUAGES);
    for (const lang of pack.supportedLanguages) {
      if (!langSet.has(lang)) {
        errors.push(`Unsupported language identifier "${lang}". Allowed: ${SUPPORTED_LANGUAGES.join(', ')}.`);
      }
    }
  }

  // 7. Entity Types Validation
  const definedEntityTypes = new Set();
  if (!pack.entityTypes || typeof pack.entityTypes !== 'object' || Array.isArray(pack.entityTypes)) {
    errors.push('Missing required property "entityTypes" (must be plain object mapping entityType -> definition).');
  } else {
    const entityEntries = Object.entries(pack.entityTypes);
    if (entityEntries.length === 0) {
      errors.push('Property "entityTypes" must define at least one entity type.');
    } else if (entityEntries.length > DOMAIN_LIMITS.MAX_ENTITY_TYPES) {
      errors.push(`Number of entity types (${entityEntries.length}) exceeds limit of ${DOMAIN_LIMITS.MAX_ENTITY_TYPES}.`);
    }

    for (const [entityId, def] of entityEntries) {
      definedEntityTypes.add(entityId.toLowerCase());

      if (!def || typeof def !== 'object' || Array.isArray(def)) {
        errors.push(`Entity definition for "${entityId}" must be an object.`);
        continue;
      }

      if (!def.displayName || typeof def.displayName !== 'string') {
        errors.push(`Entity "${entityId}" is missing required string "displayName".`);
      }

      // Code Prefixes
      if (def.codePrefixes !== undefined) {
        if (!Array.isArray(def.codePrefixes)) {
          errors.push(`Entity "${entityId}.codePrefixes" must be an array of strings.`);
        } else if (def.codePrefixes.length > DOMAIN_LIMITS.MAX_PREFIXES_PER_ENTITY) {
          errors.push(`Entity "${entityId}.codePrefixes" exceeds maximum of ${DOMAIN_LIMITS.MAX_PREFIXES_PER_ENTITY}.`);
        }
      }

      // Code Regex
      if (def.codeRegex !== undefined) {
        if (typeof def.codeRegex === 'string') {
          try {
            new RegExp(def.codeRegex);
          } catch (e) {
            errors.push(`Entity "${entityId}.codeRegex" is an invalid regular expression: ${e.message}`);
          }
        } else if (!(def.codeRegex instanceof RegExp)) {
          errors.push(`Entity "${entityId}.codeRegex" must be a string or RegExp.`);
        }
      }

      // Keywords
      if (def.keywords !== undefined) {
        if (typeof def.keywords !== 'object' || Array.isArray(def.keywords)) {
          errors.push(`Entity "${entityId}.keywords" must be an object mapping language codes to arrays.`);
        } else {
          for (const [lang, kwList] of Object.entries(def.keywords)) {
            if (!Array.isArray(kwList)) {
              errors.push(`Entity "${entityId}.keywords.${lang}" must be an array of strings.`);
            } else if (kwList.length > DOMAIN_LIMITS.MAX_KEYWORDS_PER_ENTITY) {
              errors.push(`Entity "${entityId}.keywords.${lang}" exceeds limit of ${DOMAIN_LIMITS.MAX_KEYWORDS_PER_ENTITY}.`);
            }
          }
        }
      }
    }
  }

  // 8. Intent & Slot Schemas Validation
  const definedIntents = new Set();
  if (!pack.intents || typeof pack.intents !== 'object' || Array.isArray(pack.intents)) {
    errors.push('Missing required property "intents" (must be plain object mapping intentId -> definition).');
  } else {
    const intentEntries = Object.entries(pack.intents);
    if (intentEntries.length === 0) {
      errors.push('Property "intents" must define at least one intent.');
    } else if (intentEntries.length > DOMAIN_LIMITS.MAX_INTENTS) {
      errors.push(`Number of intents (${intentEntries.length}) exceeds limit of ${DOMAIN_LIMITS.MAX_INTENTS}.`);
    }

    const primitiveSlotSet = new Set(STANDARD_PRIMITIVE_SLOTS);

    for (const [intentId, def] of intentEntries) {
      definedIntents.add(intentId);

      if (!def || typeof def !== 'object' || Array.isArray(def)) {
        errors.push(`Intent definition for "${intentId}" must be an object.`);
        continue;
      }

      if (!def.action || typeof def.action !== 'string') {
        errors.push(`Intent "${intentId}" is missing required string "action".`);
      }
      if (!def.scope || typeof def.scope !== 'string') {
        errors.push(`Intent "${intentId}" is missing required string "scope".`);
      }
      if (typeof def.isSupported !== 'boolean') {
        errors.push(`Intent "${intentId}" is missing required boolean "isSupported".`);
      }

      // Slot consistency check
      const mandatorySlots = Array.isArray(def.mandatorySlots) ? def.mandatorySlots : [];
      const optionalSlots = Array.isArray(def.optionalSlots) ? def.optionalSlots : [];

      if (!Array.isArray(def.mandatorySlots)) {
        errors.push(`Intent "${intentId}.mandatorySlots" must be an array of slot identifiers.`);
      }
      if (!Array.isArray(def.optionalSlots)) {
        errors.push(`Intent "${intentId}.optionalSlots" must be an array of slot identifiers.`);
      }

      const allSlots = [...mandatorySlots, ...optionalSlots];
      if (allSlots.length > DOMAIN_LIMITS.MAX_SLOTS_PER_INTENT) {
        errors.push(`Intent "${intentId}" total slots (${allSlots.length}) exceeds limit of ${DOMAIN_LIMITS.MAX_SLOTS_PER_INTENT}.`);
      }

      for (const slot of allSlots) {
        const slotLower = slot.toLowerCase();
        const isValidSlot = primitiveSlotSet.has(slot) || primitiveSlotSet.has(slotLower) || definedEntityTypes.has(slotLower);
        if (!isValidSlot) {
          errors.push(`Intent "${intentId}" references slot "${slot}" which is neither a primitive slot nor a defined entityType.`);
        }
      }

      // Clarification behavior check
      if (mandatorySlots.length > 0 && def.isSupported) {
        if (!def.clarificationBehavior || typeof def.clarificationBehavior !== 'object') {
          errors.push(`Intent "${intentId}" has mandatory slots but lacks required "clarificationBehavior" object.`);
        } else {
          for (const mSlot of mandatorySlots) {
            const cDef = def.clarificationBehavior[mSlot];
            if (!cDef) {
              errors.push(`Intent "${intentId}.clarificationBehavior" is missing prompt configuration for mandatory slot "${mSlot}".`);
            } else if (!cDef.promptCode || typeof cDef.promptCode !== 'string') {
              errors.push(`Intent "${intentId}.clarificationBehavior.${mSlot}" is missing required string "promptCode".`);
            }
          }
        }
      }
    }
  }

  // 9. Model Artifact Compatibility (if specified)
  if (pack.modelArtifact !== undefined) {
    const ma = pack.modelArtifact;
    if (!ma || typeof ma !== 'object' || Array.isArray(ma)) {
      errors.push('Optional property "modelArtifact" must be an object.');
    } else {
      if (!ma.path || typeof ma.path !== 'string') {
        errors.push('Property "modelArtifact.path" must be a non-empty string.');
      }
      if (Array.isArray(ma.classes)) {
        for (const cls of ma.classes) {
          if (!definedIntents.has(cls)) {
            errors.push(`Model artifact declares class "${cls}" which is not defined in domain intents.`);
          }
        }
      }
      if (ma.expectedChecksum !== undefined && typeof ma.expectedChecksum !== 'string') {
        errors.push('Property "modelArtifact.expectedChecksum" must be a string.');
      }
    }
  }

  // 10. Generic Guard Words Check (if specified)
  if (pack.genericGuardWords !== undefined) {
    if (typeof pack.genericGuardWords !== 'object' || Array.isArray(pack.genericGuardWords)) {
      errors.push('Optional property "genericGuardWords" must be an object mapping language to word arrays.');
    } else {
      let count = 0;
      for (const [lang, list] of Object.entries(pack.genericGuardWords)) {
        if (!Array.isArray(list)) {
          errors.push(`Property "genericGuardWords.${lang}" must be an array of strings.`);
        } else {
          count += list.length;
        }
      }
      if (count > DOMAIN_LIMITS.MAX_GUARDWORDS) {
        errors.push(`Total generic guard words (${count}) exceeds limit of ${DOMAIN_LIMITS.MAX_GUARDWORDS}.`);
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

module.exports = {
  validateDomainPack,
  inspectObjectStructure
};

