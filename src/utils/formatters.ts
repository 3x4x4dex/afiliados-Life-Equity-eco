/**
 * Date and number formatting utilities
 */

export function formatDate(dateString: string): string {
  if (!dateString) return '-';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      // If it's already DD/MM/YYYY
      return dateString;
    }
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return dateString;
  }
}

export function formatDateShort(dateString: string): string {
  if (!dateString) return '-';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(date);
  } catch {
    return dateString;
  }
}

/**
 * Format string as birthdate: DD/MM/YYYY
 */
export function formatBirthDateInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
}

/**
 * Validates if DD/MM/YYYY is a plausible calendar date and user is at least age 14
 */
export function isValidBirthDate(birthDate: string): { valid: boolean; error?: string; age?: number } {
  const parts = birthDate.split('/');
  if (parts.length !== 3) return { valid: false, error: 'Formato deve ser DD/MM/AAAA' };
  
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  const year = parseInt(parts[2], 10);

  if (isNaN(day) || isNaN(month) || isNaN(year)) {
    return { valid: false, error: 'Data inválida' };
  }

  if (month < 1 || month > 12) return { valid: false, error: 'Mês inválido' };
  if (day < 1 || day > 31) return { valid: false, error: 'Dia inválido' };
  if (year < 1900 || year > new Date().getFullYear()) return { valid: false, error: 'Ano inválido' };

  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return { valid: false, error: 'Data inexistente no calendário' };
  }

  const today = new Date();
  let age = today.getFullYear() - year;
  const m = today.getMonth() - (month - 1);
  if (m < 0 || (m === 0 && today.getDate() < day)) {
    age--;
  }

  if (age < 14) {
    return { valid: false, error: 'Idade mínima para cadastro é 14 anos', age };
  }
  if (age > 120) {
    return { valid: false, error: 'Verifique o ano de nascimento', age };
  }

  return { valid: true, age };
}

/**
 * Format BRL Currency with support for micro-values up to 8 decimals
 */
export function formatBRL(value: number, maxDecimals: number = 8): string {
  if (value === 0 || isNaN(value)) return 'R$ 0,00';

  const absVal = Math.abs(value);
  const str = absVal.toString();
  let decimals = 2;

  if (str.includes('e-')) {
    const exponent = parseInt(str.split('e-')[1], 10);
    decimals = Math.min(maxDecimals, Math.max(2, exponent));
  } else if (str.includes('.')) {
    const fracPart = str.split('.')[1];
    const cleanFrac = fracPart.replace(/0+$/, '');
    decimals = Math.max(2, Math.min(maxDecimals, cleanFrac.length || 2));
  }

  if (absVal < 0.01 && absVal > 0) {
    decimals = Math.max(decimals, Math.min(maxDecimals, 8));
  }

  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: Math.max(2, Math.min(maxDecimals, decimals)),
  }).format(value);
}

/**
 * Format Token LEE Amount with support up to 8 decimal places
 */
export function formatLEE(amount: number, maxDecimals: number = 8): string {
  if (amount === 0 || isNaN(amount)) return '0';

  const absAmt = Math.abs(amount);
  const str = absAmt.toString();
  let decimals = 0;

  if (str.includes('e-')) {
    const exponent = parseInt(str.split('e-')[1], 10);
    decimals = Math.min(maxDecimals, exponent);
  } else if (str.includes('.')) {
    const fracPart = str.split('.')[1];
    const cleanFrac = fracPart.replace(/0+$/, '');
    decimals = Math.min(maxDecimals, cleanFrac.length);
  }

  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: Math.max(decimals, 0),
  }).format(amount);
}

/**
 * Generate a unique, readable referral code (e.g. LEE-78K2M)
 */
export function generateReferralCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // omit ambiguous characters like 0, O, 1, I
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `LEE-${code}`;
}
