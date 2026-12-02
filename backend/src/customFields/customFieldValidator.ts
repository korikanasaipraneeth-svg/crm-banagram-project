import {
  CustomFieldDefinition,
  CustomFieldType,
  EntityType,
  FIELD_KEY_REGEX,
  RESERVED_SYSTEM_KEYS,
  SelectOption,
  VALID_ENTITY_TYPES,
  VALID_FIELD_TYPES,
  ValidationRules,
} from './customFieldTypes.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[0-9\s\-().]{7,20}$/;

export function assertValidEntityType(entityType: string): EntityType {
  if (!VALID_ENTITY_TYPES.includes(entityType as EntityType)) {
    throw {
      status: 400,
      code: 'INVALID_ENTITY_TYPE',
      message: `Invalid entityType "${entityType}". Must be one of: ${VALID_ENTITY_TYPES.join(', ')}`,
    };
  }
  return entityType as EntityType;
}

export function assertValidFieldType(fieldType: string): CustomFieldType {
  if (!VALID_FIELD_TYPES.includes(fieldType as CustomFieldType)) {
    throw {
      status: 400,
      code: 'INVALID_FIELD_TYPE',
      message: `Invalid fieldType "${fieldType}". Must be one of: ${VALID_FIELD_TYPES.join(', ')}`,
    };
  }
  return fieldType as CustomFieldType;
}

export function assertValidFieldKey(entityType: EntityType, fieldKey: string): string {
  const normalized = (fieldKey || '').trim().toLowerCase();
  if (!FIELD_KEY_REGEX.test(normalized)) {
    throw {
      status: 400,
      code: 'INVALID_FIELD_KEY',
      message: 'fieldKey must be 2-49 chars, start with a lowercase letter, and contain only a-z, 0-9, or _.',
    };
  }
  if (RESERVED_SYSTEM_KEYS[entityType].has(normalized)) {
    throw {
      status: 400,
      code: 'RESERVED_FIELD_KEY',
      message: `fieldKey "${normalized}" is a reserved system field for ${entityType}.`,
    };
  }
  return normalized;
}

export function validateValidationRules(rules: any): ValidationRules {
  if (!rules || typeof rules !== 'object') return {};
  const clean: ValidationRules = {};
  if (rules.min !== undefined && rules.min !== null && rules.min !== '') {
    const n = Number(rules.min);
    if (!Number.isFinite(n)) throw { status: 400, code: 'INVALID_VALIDATION_RULE', message: 'validationRules.min must be a number.' };
    clean.min = n;
  }
  if (rules.max !== undefined && rules.max !== null && rules.max !== '') {
    const n = Number(rules.max);
    if (!Number.isFinite(n)) throw { status: 400, code: 'INVALID_VALIDATION_RULE', message: 'validationRules.max must be a number.' };
    clean.max = n;
  }
  if (clean.min !== undefined && clean.max !== undefined && clean.min > clean.max) {
    throw { status: 400, code: 'INVALID_VALIDATION_RULE', message: 'validationRules.min cannot exceed validationRules.max.' };
  }
  if (rules.minLength !== undefined && rules.minLength !== null && rules.minLength !== '') {
    const n = Number(rules.minLength);
    if (!Number.isInteger(n) || n < 0) throw { status: 400, code: 'INVALID_VALIDATION_RULE', message: 'validationRules.minLength must be a non-negative integer.' };
    clean.minLength = n;
  }
  if (rules.maxLength !== undefined && rules.maxLength !== null && rules.maxLength !== '') {
    const n = Number(rules.maxLength);
    if (!Number.isInteger(n) || n < 1) throw { status: 400, code: 'INVALID_VALIDATION_RULE', message: 'validationRules.maxLength must be a positive integer.' };
    clean.maxLength = n;
  }
  if (clean.minLength !== undefined && clean.maxLength !== undefined && clean.minLength > clean.maxLength) {
    throw { status: 400, code: 'INVALID_VALIDATION_RULE', message: 'validationRules.minLength cannot exceed validationRules.maxLength.' };
  }
  if (rules.pattern !== undefined && rules.pattern !== null && rules.pattern !== '') {
    try {
      new RegExp(String(rules.pattern));
    } catch {
      throw { status: 400, code: 'INVALID_VALIDATION_RULE', message: 'validationRules.pattern must be a valid regular expression.' };
    }
    clean.pattern = String(rules.pattern);
  }
  return clean;
}

export function validateSelectOptions(fieldType: CustomFieldType, options: any): SelectOption[] {
  if (fieldType !== 'single_select' && fieldType !== 'multi_select') {
    return [];
  }
  if (!Array.isArray(options) || options.length === 0) {
    throw {
      status: 400,
      code: 'OPTIONS_REQUIRED',
      message: `Field type "${fieldType}" requires at least one select option.`,
    };
  }
  const seen = new Set<string>();
  return options.map((opt: any) => {
    const value = String(typeof opt === 'string' ? opt : opt?.value ?? '').trim();
    const label = String(typeof opt === 'string' ? opt : opt?.label ?? value).trim();
    if (!value) {
      throw { status: 400, code: 'INVALID_OPTION', message: 'Select option value cannot be empty.' };
    }
    if (seen.has(value)) {
      throw { status: 400, code: 'DUPLICATE_OPTION', message: `Duplicate select option value "${value}".` };
    }
    seen.add(value);
    return opt?.color ? { value, label, color: String(opt.color) } : { value, label };
  });
}

export interface NormalizedTypedValue {
  isEmpty: boolean;
  rawValue: any;
  valueText: string | null;
  valueNumber: number | null;
  valueBoolean: boolean | null;
  valueDate: string | null;
  valueJson: any;
}

export function validateAndNormalizeFieldValue(
  def: CustomFieldDefinition,
  input: any,
  enforceRequired: boolean
): NormalizedTypedValue {
  const isNullish = input === undefined || input === null || input === '' || (Array.isArray(input) && input.length === 0);

  if (isNullish) {
    if (enforceRequired && def.isRequired) {
      throw {
        status: 400,
        code: 'REQUIRED_CUSTOM_FIELD',
        message: `Field "${def.fieldName}" (${def.fieldKey}) is required.`,
      };
    }
    return {
      isEmpty: true,
      rawValue: null,
      valueText: null,
      valueNumber: null,
      valueBoolean: null,
      valueDate: null,
      valueJson: null,
    };
  }

  const rules = def.validationRules || {};

  switch (def.fieldType) {
    case 'text':
    case 'textarea': {
      const s = String(input);
      if (rules.minLength !== undefined && s.length < rules.minLength) {
        throw { status: 400, code: 'VALIDATION_ERROR', message: `"${def.fieldName}" must be at least ${rules.minLength} characters.` };
      }
      if (rules.maxLength !== undefined && s.length > rules.maxLength) {
        throw { status: 400, code: 'VALIDATION_ERROR', message: `"${def.fieldName}" must be at most ${rules.maxLength} characters.` };
      }
      if (rules.pattern && !new RegExp(rules.pattern).test(s)) {
        throw { status: 400, code: 'VALIDATION_ERROR', message: `"${def.fieldName}" does not match the required format.` };
      }
      return { isEmpty: false, rawValue: s, valueText: s, valueNumber: null, valueBoolean: null, valueDate: null, valueJson: null };
    }

    case 'email': {
      const s = String(input).trim();
      if (!EMAIL_REGEX.test(s)) {
        throw { status: 400, code: 'VALIDATION_ERROR', message: `"${def.fieldName}" must be a valid email address.` };
      }
      return { isEmpty: false, rawValue: s, valueText: s, valueNumber: null, valueBoolean: null, valueDate: null, valueJson: null };
    }

    case 'phone': {
      const s = String(input).trim();
      if (!PHONE_REGEX.test(s)) {
        throw { status: 400, code: 'VALIDATION_ERROR', message: `"${def.fieldName}" must be a valid phone number.` };
      }
      return { isEmpty: false, rawValue: s, valueText: s, valueNumber: null, valueBoolean: null, valueDate: null, valueJson: null };
    }

    case 'url': {
      const s = String(input).trim();
      try {
        const parsed = new URL(s);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          throw new Error('Invalid protocol');
        }
      } catch {
        throw { status: 400, code: 'VALIDATION_ERROR', message: `"${def.fieldName}" must be a valid http(s) URL.` };
      }
      return { isEmpty: false, rawValue: s, valueText: s, valueNumber: null, valueBoolean: null, valueDate: null, valueJson: null };
    }

    case 'number':
    case 'decimal':
    case 'currency': {
      const num = typeof input === 'number' ? input : Number(String(input).trim());
      if (!Number.isFinite(num)) {
        throw { status: 400, code: 'VALIDATION_ERROR', message: `"${def.fieldName}" must be a valid number.` };
      }
      if (def.fieldType === 'number' && !Number.isInteger(num)) {
        throw { status: 400, code: 'VALIDATION_ERROR', message: `"${def.fieldName}" must be an integer.` };
      }
      if (rules.min !== undefined && num < rules.min) {
        throw { status: 400, code: 'VALIDATION_ERROR', message: `"${def.fieldName}" must be >= ${rules.min}.` };
      }
      if (rules.max !== undefined && num > rules.max) {
        throw { status: 400, code: 'VALIDATION_ERROR', message: `"${def.fieldName}" must be <= ${rules.max}.` };
      }
      return { isEmpty: false, rawValue: num, valueText: String(num), valueNumber: num, valueBoolean: null, valueDate: null, valueJson: null };
    }

    case 'boolean': {
      let b: boolean;
      if (typeof input === 'boolean') b = input;
      else if (input === 'true' || input === '1' || input === 1) b = true;
      else if (input === 'false' || input === '0' || input === 0) b = false;
      else {
        throw { status: 400, code: 'VALIDATION_ERROR', message: `"${def.fieldName}" must be a boolean.` };
      }
      return { isEmpty: false, rawValue: b, valueText: String(b), valueNumber: null, valueBoolean: b, valueDate: null, valueJson: null };
    }

    case 'date':
    case 'datetime': {
      const d = new Date(String(input));
      if (Number.isNaN(d.getTime())) {
        throw { status: 400, code: 'VALIDATION_ERROR', message: `"${def.fieldName}" must be a valid date.` };
      }
      const iso = def.fieldType === 'date' ? d.toISOString().slice(0, 10) : d.toISOString();
      return { isEmpty: false, rawValue: iso, valueText: iso, valueNumber: null, valueBoolean: null, valueDate: d.toISOString(), valueJson: null };
    }

    case 'single_select': {
      const s = String(input).trim();
      const allowed = new Set((def.options || []).map((o) => o.value));
      if (!allowed.has(s)) {
        throw { status: 400, code: 'VALIDATION_ERROR', message: `"${def.fieldName}" has invalid option "${s}".` };
      }
      return { isEmpty: false, rawValue: s, valueText: s, valueNumber: null, valueBoolean: null, valueDate: null, valueJson: null };
    }

    case 'multi_select': {
      const arr = Array.isArray(input) ? input.map((v) => String(v).trim()) : [String(input).trim()];
      const unique = Array.from(new Set(arr.filter(Boolean)));
      const allowed = new Set((def.options || []).map((o) => o.value));
      for (const item of unique) {
        if (!allowed.has(item)) {
          throw { status: 400, code: 'VALIDATION_ERROR', message: `"${def.fieldName}" has invalid option "${item}".` };
        }
      }
      return { isEmpty: false, rawValue: unique, valueText: unique.join(', '), valueNumber: null, valueBoolean: null, valueDate: null, valueJson: unique };
    }
  }
}
