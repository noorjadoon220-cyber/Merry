export type BodyStyle = 'Sedan' | 'SUV' | 'Coupe' | 'Hatchback' | 'Wagon' | 'Pickup';
export type FuelType = 'Electric' | 'Plug-in Hybrid' | 'Hybrid' | 'Gasoline';
export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export type TimeSlot =
  | '09:00 AM'
  | '10:30 AM'
  | '12:00 PM'
  | '02:00 PM'
  | '03:30 PM'
  | '05:00 PM';

export const TIME_SLOTS: readonly TimeSlot[] = [
  '09:00 AM',
  '10:30 AM',
  '12:00 PM',
  '02:00 PM',
  '03:30 PM',
  '05:00 PM',
] as const;

export const BOOKING_STATUS_OPTIONS: readonly BookingStatus[] = [
  'pending',
  'confirmed',
  'completed',
  'cancelled',
] as const;

export const BOOTSTRAPPED_ADMIN_EMAIL = 'noorjadoon220@gmail.com';

export interface CarColorOption {
  name: string;
  hex: string;
}

export interface CarModel {
  id: string;
  brand: string;
  model: string;
  year: number;
  bodyStyle: BodyStyle;
  price: number;
  tagline: string;
  description: string;
  imageUrl: string;
  engine: string;
  transmission: string;
  fuelType: FuelType;
  mileage: string;
  efficiencyScore: number;
  horsepower: string;
  torque: string;
  acceleration: string;
  drivetrain: string;
  seating: number;
  cargoVolume: string;
  warranty: string;
  colors: CarColorOption[];
  defaultAvailable: boolean;
}

export interface CarInventoryState {
  carId: string;
  brand: string;
  model: string;
  available: boolean;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface TestDriveBooking {
  id: string;
  bookingRef: string;
  ownerId: string;
  carId: string;
  carBrand: string;
  carModel: string;
  carPrice: number;
  selectedColor: string;
  customerName: string;
  contactPhone: string;
  customerEmail: string;
  preferredDate: string;
  preferredTime: TimeSlot;
  notes: string;
  status: BookingStatus;
  isSampleData: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface BookingFormValues {
  customerName: string;
  contactPhone: string;
  customerEmail: string;
  carId: string;
  selectedColor: string;
  preferredDate: string;
  preferredTime: TimeSlot;
  notes: string;
}

export interface BookingFormErrors {
  customerName?: string;
  contactPhone?: string;
  customerEmail?: string;
  carId?: string;
  selectedColor?: string;
  preferredDate?: string;
  preferredTime?: string;
  notes?: string;
}

export type AppView = 'showroom' | 'compare' | 'my-bookings' | 'admin';

export const BLUEPRINT_LIMITS = {
  carIdPattern: /^[a-zA-Z0-9_-]+$/,
  bookingRefPattern: /^MM-[A-Z0-9]{6}$/,
  phonePattern: /^[+0-9()\-\s]{7,24}$/,
  emailPattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  datePattern: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  customerNameMin: 2,
  customerNameMax: 100,
  contactPhoneMin: 7,
  contactPhoneMax: 24,
  customerEmailMin: 5,
  customerEmailMax: 120,
  selectedColorMin: 1,
  selectedColorMax: 50,
  notesMax: 500,
} as const;
