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
    // mileage: eliminado - la columna 'kilometraje' no existe en la base de datos
    cost: `El ${field} debe ser un monto válido mayor o igual a 0`,
    required: `El ${field} es obligatorio`,
  };
  
  return messages[validationType] || `El ${field} no es válido`;
};