/**
 * Funciones de validación reutilizables para formularios
 */

/**
 * Valida que un email tenga formato válido
 * @param email - El email a validar
 * @returns true si el email es válido, false en caso contrario
 */
export const validateEmail = (email: string): boolean => {
  if (!email || email.trim() === '') return false;

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
};

/**
 * Valida que un valor sea un número válido
 * @param value - El valor a validar
 * @returns true si es un número válido, false en caso contrario
 */
export const validateNumber = (value: string): boolean => {
  if (!value || value.trim() === '') return false;

  const number = parseFloat(value.trim());
  return !isNaN(number) && isFinite(number) && number >= 0;
};

/**
 * Valida que un valor sea un número entero válido
 * @param value - El valor a validar
 * @returns true si es un número entero válido, false en caso contrario
 */
export const validateInteger = (value: string): boolean => {
  if (!value || value.trim() === '') return false;

  const number = parseInt(value.trim());
  return !isNaN(number) && isFinite(number) && number >= 0 && Number.isInteger(number);
};

/**
 * Valida que una placa tenga formato válido (formato peruano)
 * @param plate - La placa a validar
 * @returns true si la placa es válida, false en caso contrario
 */
export const validatePlate = (plate: string): boolean => {
  if (!plate || plate.trim() === '') return false;

  const cleanPlate = plate.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

  // Formato antiguo: ABC-123 (3 letras + 3 números)
  const oldFormat = /^[A-Z]{3}[0-9]{3}$/;

  // Formato nuevo: ABC-1234 (3 letras + 4 números)
  const newFormat = /^[A-Z]{3}[0-9]{4}$/;

  return oldFormat.test(cleanPlate) || newFormat.test(cleanPlate);
};

/**
 * Valida que un DNI tenga formato válido (8 dígitos)
 * @param dni - El DNI a validar
 * @returns true si el DNI es válido, false en caso contrario
 */
export const validateDNI = (dni: string): boolean => {
  if (!dni || dni.trim() === '') return false;

  const cleanDNI = dni.trim().replace(/[^0-9]/g, '');
  return /^[0-9]{8}$/.test(cleanDNI);
};

/**
 * Valida que un teléfono tenga formato válido
 * @param phone - El teléfono a validar
 * @returns true si el teléfono es válido, false en caso contrario
 */
export const validatePhone = (phone: string): boolean => {
  if (!phone || phone.trim() === '') return false;

  const cleanPhone = phone.trim().replace(/[^0-9]/g, '');
  // Acepta números de 7 a 15 dígitos
  return /^[0-9]{7,15}$/.test(cleanPhone);
};

/**
 * Valida que un año sea válido (entre 1900 y año actual + 1)
 * @param year - El año a validar
 * @returns true si el año es válido, false en caso contrario
 */
export const validateYear = (year: string): boolean => {
  if (!validateInteger(year)) return false;

  const yearNum = parseInt(year);
  const currentYear = new Date().getFullYear();

  return yearNum >= 1900 && yearNum <= currentYear + 1;
};

// Función validateMileage eliminada - la columna 'kilometraje' no existe en la base de datos

/**
 * Valida que un costo/precio sea válido
 * @param cost - El costo a validar
 * @returns true si el costo es válido, false en caso contrario
 */
export const validateCost = (cost: string): boolean => {
  if (!cost || cost.trim() === '') return false;

  const number = parseFloat(cost.trim());
  return !isNaN(number) && isFinite(number) && number >= 0;
};

/**
 * Valida que un texto no esté vacío y tenga una longitud mínima
 * @param text - El texto a validar
 * @param minLength - Longitud mínima requerida (por defecto 1)
 * @returns true si el texto es válido, false en caso contrario
 */
export const validateRequiredText = (text: string, minLength: number = 1): boolean => {
  if (!text || text.trim() === '') return false;
  return text.trim().length >= minLength;
};

/**
 * Obtiene un mensaje de error personalizado para cada tipo de validación
 * @param field - El nombre del campo
 * @param validationType - El tipo de validación que falló
 * @returns El mensaje de error correspondiente
 */
export const getValidationMessage = (field: string, validationType: string): string => {
  const messages: Record<string, string> = {
    email: `El ${field} debe tener un formato válido (ejemplo@correo.com)`,
    number: `El ${field} debe ser un número válido mayor o igual a 0`,
    integer: `El ${field} debe ser un número entero válido mayor o igual a 0`,
    plate: `La ${field} debe tener formato válido (ABC123 o ABC1234)`,
    dni: `El ${field} debe tener 8 dígitos`,
    phone: `El ${field} debe tener entre 7 y 15 dígitos`,
    year: `El ${field} debe ser un año válido entre 1900 y ${new Date().getFullYear() + 1}`,
    cost: `El ${field} debe ser un monto válido mayor o igual a 0`,
    required: `El ${field} es obligatorio`,
    password: `La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número`,
    xss: `El ${field} contiene caracteres no permitidos`,
    injection: `El ${field} contiene patrones no permitidos`,
    length: `El ${field} excede la longitud máxima permitida`,
  };

  return messages[validationType] || `El ${field} no es válido`;
};

// ==========================================
// SECURITY VALIDATION FUNCTIONS
// ==========================================

/**
 * Sanitiza un input removiendo caracteres potencialmente peligrosos
 * @param input - El texto a sanitizar
 * @returns El texto sanitizado
 */
export const sanitizeInput = (input: string): string => {
  if (!input) return '';

  return input
    .trim()
    // Remove null bytes
    .replace(/\0/g, '')
    // Remove control characters except newline and tab
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    // Normalize whitespace
    .replace(/\s+/g, ' ');
};

/**
 * Escapa caracteres HTML para prevenir XSS
 * @param input - El texto a escapar
 * @returns El texto con caracteres HTML escapados
 */
export const escapeHtml = (input: string): string => {
  if (!input) return '';

  const htmlEntities: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;',
    '`': '&#x60;',
    '=': '&#x3D;'
  };

  return input.replace(/[&<>"'`=/]/g, char => htmlEntities[char] || char);
};

/**
 * Valida que el input no contenga patrones de SQL Injection
 * @param input - El texto a validar
 * @returns true si es seguro, false si contiene patrones sospechosos
 */
export const validateNoSQLInjection = (input: string): boolean => {
  if (!input) return true;

  const sqlPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|TRUNCATE|EXEC|EXECUTE|UNION|INTO|FROM|WHERE|AND|OR|NOT|NULL|TRUE|FALSE|LIKE|IN|BETWEEN|EXISTS|HAVING|GROUP|ORDER|BY|ASC|DESC|LIMIT|OFFSET|JOIN|LEFT|RIGHT|INNER|OUTER|CROSS|ON|SET|VALUES|TABLE|DATABASE|SCHEMA|INDEX|VIEW|PROCEDURE|FUNCTION|TRIGGER|GRANT|REVOKE)\b)/gi,
    /('|"|;|--|\*|\/\*|\*\/|\\)/g,
    /(=\s*['"])/gi,
    /(\b(OR|AND)\s+\d+\s*=\s*\d+)/gi,
    /(UNION\s+ALL\s+SELECT)/gi,
    /(\bOR\s+['"]?\w+['"]?\s*=\s*['"]?\w+['"]?)/gi,
  ];

  const lowerInput = input.toLowerCase();

  // Check for SQL keywords combined with dangerous characters
  for (const pattern of sqlPatterns) {
    if (pattern.test(input) || pattern.test(lowerInput)) {
      // Allow common words that might match but aren't dangerous
      const safeWords = ['and', 'or', 'not', 'set', 'on', 'by', 'in', 'true', 'false', 'null', 'order', 'like'];
      const words = lowerInput.split(/\s+/);
      const hasDangerousCombination = words.some((word, index) => {
        if (safeWords.includes(word) && index > 0) {
          return false; // Single word is probably fine
        }
        return /('|"|;|--|=)/.test(input);
      });

      if (hasDangerousCombination) {
        return false;
      }
    }
  }

  return true;
};

/**
 * Valida que el input no contenga patrones de XSS
 * @param input - El texto a validar
 * @returns true si es seguro, false si contiene patrones sospechosos
 */
export const validateNoXSS = (input: string): boolean => {
  if (!input) return true;

  const xssPatterns = [
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    /<\s*script/gi,
    /javascript\s*:/gi,
    /on\w+\s*=/gi, // onclick=, onerror=, etc.
    /<\s*iframe/gi,
    /<\s*object/gi,
    /<\s*embed/gi,
    /<\s*link/gi,
    /<\s*style/gi,
    /<\s*img[^>]+onerror/gi,
    /expression\s*\(/gi,
    /url\s*\(/gi,
    /data\s*:/gi,
    /vbscript\s*:/gi,
  ];

  for (const pattern of xssPatterns) {
    if (pattern.test(input)) {
      return false;
    }
  }

  return true;
};

/**
 * Valida que una contraseña sea fuerte
 * @param password - La contraseña a validar
 * @returns true si cumple los requisitos, false en caso contrario
 */
export const validatePassword = (password: string): boolean => {
  if (!password || password.length < 8) return false;

  // Al menos una mayúscula
  if (!/[A-Z]/.test(password)) return false;

  // Al menos una minúscula
  if (!/[a-z]/.test(password)) return false;

  // Al menos un número
  if (!/[0-9]/.test(password)) return false;

  // Opcional: al menos un carácter especial
  // if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) return false;

  return true;
};

/**
 * Valida que un texto no exceda una longitud máxima
 * @param text - El texto a validar
 * @param maxLength - La longitud máxima permitida
 * @returns true si está dentro del límite, false si excede
 */
export const validateLength = (text: string, maxLength: number): boolean => {
  if (!text) return true;
  return text.length <= maxLength;
};

/**
 * Valida un input de forma completa (sanitización + seguridad)
 * @param input - El texto a validar
 * @param options - Opciones de validación
 * @returns Objeto con resultado de validación y texto sanitizado
 */
export const validateSecureInput = (
  input: string,
  options: {
    maxLength?: number;
    required?: boolean;
    minLength?: number;
    checkXSS?: boolean;
    checkSQLInjection?: boolean;
  } = {}
): { isValid: boolean; sanitized: string; error?: string } => {
  const {
    maxLength = 1000,
    required = false,
    minLength = 0,
    checkXSS = true,
    checkSQLInjection = true
  } = options;

  // Sanitize first
  const sanitized = sanitizeInput(input);

  // Check required
  if (required && !sanitized) {
    return { isValid: false, sanitized, error: 'Este campo es obligatorio' };
  }

  // Check min length
  if (sanitized && sanitized.length < minLength) {
    return { isValid: false, sanitized, error: `Mínimo ${minLength} caracteres` };
  }

  // Check max length
  if (!validateLength(sanitized, maxLength)) {
    return { isValid: false, sanitized, error: `Máximo ${maxLength} caracteres` };
  }

  // Check XSS
  if (checkXSS && !validateNoXSS(sanitized)) {
    return { isValid: false, sanitized, error: 'Contiene caracteres no permitidos' };
  }

  // Check SQL Injection
  if (checkSQLInjection && !validateNoSQLInjection(sanitized)) {
    return { isValid: false, sanitized, error: 'Contiene patrones no permitidos' };
  }

  return { isValid: true, sanitized };
};

/**
 * Valida formato de VIN (Vehicle Identification Number)
 * @param vin - El VIN a validar
 * @returns true si es válido, false en caso contrario
 */
export const validateVIN = (vin: string): boolean => {
  if (!vin || vin.trim() === '') return true; // Optional field

  const cleanVIN = vin.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

  // VIN debe tener exactamente 17 caracteres
  if (cleanVIN.length !== 17) return false;

  // VIN no puede contener I, O, Q
  if (/[IOQ]/.test(cleanVIN)) return false;

  return true;
};

/**
 * Valida RUC peruano (11 dígitos)
 * @param ruc - El RUC a validar
 * @returns true si es válido, false en caso contrario
 */
export const validateRUC = (ruc: string): boolean => {
  if (!ruc || ruc.trim() === '') return false;

  const cleanRUC = ruc.trim().replace(/[^0-9]/g, '');

  // RUC debe tener 11 dígitos
  if (!/^[0-9]{11}$/.test(cleanRUC)) return false;

  // RUC debe empezar con 10, 15, 17 o 20
  const prefix = cleanRUC.substring(0, 2);
  if (!['10', '15', '17', '20'].includes(prefix)) return false;

  return true;
};