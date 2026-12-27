import {
  BLUEPRINT_LIMITS,
  TIME_SLOTS,
  type BookingFormErrors,
  type BookingFormValues,
  type TimeSlot,
} from '../types.ts';
import { CATALOG_CAR_IDS } from '../data/cars.ts';

export function getTodayDateInputValue(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDateDaysFromNow(days: number): string {
  const target = new Date();
  target.setDate(target.getDate() + days);
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, '0');
  const day = String(target.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatReadableDate(isoDate: string): string {
  if (!BLUEPRINT_LIMITS.datePattern.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(dateObj);
}

export function generateBookingRef(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
  }
  return `MM-${suffix}`;
}

export function validateBookingForm(values: BookingFormValues): BookingFormErrors {
  const errors: BookingFormErrors = {};

  const trimmedName = values.customerName.trim();
  if (!trimmedName) {
    errors.customerName = 'Please enter your full name.';
  } else if (trimmedName.length < BLUEPRINT_LIMITS.customerNameMin) {
    errors.customerName = 'Name must be at least 2 characters.';
  } else if (trimmedName.length > BLUEPRINT_LIMITS.customerNameMax) {
    errors.customerName = `Name cannot exceed ${BLUEPRINT_LIMITS.customerNameMax} characters.`;
  }

  const trimmedPhone = values.contactPhone.trim();
  if (!trimmedPhone) {
    errors.contactPhone = 'Please enter a contact phone number.';
  } else if (
    trimmedPhone.length < BLUEPRINT_LIMITS.contactPhoneMin ||
    trimmedPhone.length > BLUEPRINT_LIMITS.contactPhoneMax ||
    !BLUEPRINT_LIMITS.phonePattern.test(trimmedPhone)
  ) {
    errors.contactPhone = 'Enter a valid phone number (digits, spaces, +, -, parentheses).';
  }

  const trimmedEmail = values.customerEmail.trim();
  if (!trimmedEmail) {
    errors.customerEmail = 'Please enter your email address.';
  } else if (
    trimmedEmail.length < BLUEPRINT_LIMITS.customerEmailMin ||
    trimmedEmail.length > BLUEPRINT_LIMITS.customerEmailMax ||
    !BLUEPRINT_LIMITS.emailPattern.test(trimmedEmail)
  ) {
    errors.customerEmail = 'Please enter a valid email address.';
  }

  if (!CATALOG_CAR_IDS.includes(values.carId as (typeof CATALOG_CAR_IDS)[number])) {
    errors.carId = 'Please select an available vehicle model.';
  }

  const trimmedColor = values.selectedColor.trim();
  if (
    trimmedColor.length < BLUEPRINT_LIMITS.selectedColorMin ||
    trimmedColor.length > BLUEPRINT_LIMITS.selectedColorMax
  ) {
    errors.selectedColor = 'Please choose a preferred exterior color.';
  }

  const today = getTodayDateInputValue();
  if (!values.preferredDate) {
    errors.preferredDate = 'Please select a preferred test drive date.';
  } else if (!BLUEPRINT_LIMITS.datePattern.test(values.preferredDate)) {
    errors.preferredDate = 'Date must follow YYYY-MM-DD format.';
  } else if (values.preferredDate < today) {
    errors.preferredDate = 'Please select today or a future date.';
  }

  if (!TIME_SLOTS.includes(values.preferredTime as TimeSlot)) {
    errors.preferredTime = 'Please select a valid appointment time slot.';
  }

  if (values.notes.length > BLUEPRINT_LIMITS.notesMax) {
    errors.notes = `Notes cannot exceed ${BLUEPRINT_LIMITS.notesMax} characters.`;
  }

  return errors;
}

export function validateRescheduleFields(
  preferredDate: string,
  preferredTime: TimeSlot,
  notes: string,
): Pick<BookingFormErrors, 'preferredDate' | 'preferredTime' | 'notes'> {
  const errors: Pick<BookingFormErrors, 'preferredDate' | 'preferredTime' | 'notes'> = {};
  const today = getTodayDateInputValue();
  if (!preferredDate || !BLUEPRINT_LIMITS.datePattern.test(preferredDate)) {
    errors.preferredDate = 'Please choose a valid date.';
  } else if (preferredDate < today) {
    errors.preferredDate = 'Date cannot be in the past.';
  }
  if (!TIME_SLOTS.includes(preferredTime)) {
    errors.preferredTime = 'Please choose a valid time slot.';
  }
  if (notes.length > BLUEPRINT_LIMITS.notesMax) {
    errors.notes = `Notes cannot exceed ${BLUEPRINT_LIMITS.notesMax} characters.`;
  }
  return errors;
}

export function timeSlotToMinutes(slot: TimeSlot): number {
  const match = /^(\d{2}):(\d{2})\s+(AM|PM)$/.exec(slot);
  if (!match) return 0;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3];
  if (meridiem === 'PM' && hours !== 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

export function isTimeSlotPast(isoDate: string, slot: TimeSlot): boolean {
  if (!BLUEPRINT_LIMITS.datePattern.test(isoDate)) return false;
  const today = getTodayDateInputValue();
  if (isoDate < today) return true;
  if (isoDate > today) return false;
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  return timeSlotToMinutes(slot) <= currentMinutes;
}

export function getFirstAvailableTimeSlot(
  isoDate: string,
  bookedSlots: readonly TimeSlot[],
): TimeSlot | null {
  for (const slot of TIME_SLOTS) {
    if (!isTimeSlotPast(isoDate, slot) && !bookedSlots.includes(slot)) {
      return slot;
    }
  }
  return null;
}

export function buildSlotDocId(
  carId: string,
  isoDate: string,
  slot: TimeSlot,
): string {
  const compactSlot = slot.replace(/[^A-Z0-9]/g, '');
  return `${carId}_${isoDate}_${compactSlot}`;
}
