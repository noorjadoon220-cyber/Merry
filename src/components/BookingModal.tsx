import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Loader2,
  LogIn,
  X,
} from 'lucide-react';
import {
  type BookingFormErrors,
  type BookingFormValues,
  type CarModel,
  type TestDriveBooking,
  type TimeSlot,
} from '../types.ts';
import { formatCurrency } from '../data/cars.ts';
import { useAuth } from '../context/AuthContext.tsx';
import {
  createTestDriveBooking,
  fetchBookedSlotsForCarDate,
} from '../lib/bookingService.ts';
import { getReadableErrorMessage } from '../lib/firebase.ts';
import {
  formatReadableDate,
  getDateDaysFromNow,
  getFirstAvailableTimeSlot,
  getTodayDateInputValue,
  isTimeSlotPast,
  validateBookingForm,
} from '../lib/validation.ts';
import { CarImage } from './CarImage.tsx';
import { StatusLabel } from './StatusLabel.tsx';
import { TimeSlotPicker } from './TimeSlotPicker.tsx';

interface BookingModalProps {
  isOpen: boolean;
  cars: CarModel[];
  availabilityMap: Record<string, boolean>;
  initialCarId: string;
  initialColor: string;
  onClose: () => void;
  onBookingCreated: (booking: TestDriveBooking) => void;
  onViewMyBookings: () => void;
}

export function BookingModal({
  isOpen,
  cars,
  availabilityMap,
  initialCarId,
  initialColor,
  onClose,
  onBookingCreated,
  onViewMyBookings,
}: BookingModalProps) {
  const { user, authBusy, authError, clearAuthError, signInWithGoogle } = useAuth();

  const [values, setValues] = useState<BookingFormValues>({
    customerName: '',
    contactPhone: '',
    customerEmail: '',
    carId: initialCarId,
    selectedColor: initialColor,
    preferredDate: getDateDaysFromNow(1),
    preferredTime: '10:30 AM',
    notes: '',
  });
  const [errors, setErrors] = useState<BookingFormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<TestDriveBooking | null>(null);
  const [bookedSlots, setBookedSlots] = useState<TimeSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);

  const loadBookedSlots = useCallback(async (carId: string, date: string) => {
    if (!carId || !date) return;
    setSlotsLoading(true);
    setSlotsError(null);
    try {
      const taken = await fetchBookedSlotsForCarDate(carId, date);
      setBookedSlots(taken);
      setValues((prev) => {
        if (prev.carId !== carId || prev.preferredDate !== date) return prev;
        const currentUnavailable =
          taken.includes(prev.preferredTime) || isTimeSlotPast(date, prev.preferredTime);
        if (!currentUnavailable) return prev;
        const nextOpen = getFirstAvailableTimeSlot(date, taken);
        return nextOpen ? { ...prev, preferredTime: nextOpen } : prev;
      });
    } catch (error) {
      setSlotsError(getReadableErrorMessage(error));
    } finally {
      setSlotsLoading(false);
    }
  }, []);

  // Reset form state only when the modal opens or initial vehicle/color changes
  useEffect(() => {
    if (!isOpen) return;
    const defaultCar = cars.find((c) => c.id === initialCarId) ?? cars[0];
    const validColor =
      defaultCar.colors.find((col) => col.name === initialColor)?.name ??
      defaultCar.colors[0].name;
    setValues((prev) => ({
      customerName: prev.customerName || user?.displayName || '',
      contactPhone: prev.contactPhone || '',
      customerEmail: prev.customerEmail || user?.email || '',
      carId: defaultCar.id,
      selectedColor: validColor,
      preferredDate: prev.preferredDate >= getTodayDateInputValue()
        ? prev.preferredDate
        : getDateDaysFromNow(1),
      preferredTime: prev.preferredTime,
      notes: '',
    }));
    setErrors({});
    setTouched({});
    setSubmitError(null);
    setConfirmedBooking(null);
    clearAuthError();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialCarId, initialColor, cars]);

  // Autofill name/email after sign-in without clearing notes or other fields
  useEffect(() => {
    if (!isOpen || !user) return;
    setValues((prev) => ({
      ...prev,
      customerName: prev.customerName.trim() ? prev.customerName : user.displayName || '',
      customerEmail: prev.customerEmail.trim() ? prev.customerEmail : user.email || '',
    }));
  }, [isOpen, user]);

  // Fetch booked time slots whenever modal is open or car/date changes
  useEffect(() => {
    if (!isOpen || confirmedBooking) return;
    void loadBookedSlots(values.carId, values.preferredDate);
  }, [isOpen, confirmedBooking, values.carId, values.preferredDate, loadBookedSlots]);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !submitting) onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const selectedCar = cars.find((c) => c.id === values.carId) ?? cars[0];
  const isSelectedAvailable =
    availabilityMap[selectedCar.id] !== undefined
      ? availabilityMap[selectedCar.id]
      : selectedCar.defaultAvailable;

  function updateField<K extends keyof BookingFormValues>(field: K, value: BookingFormValues[K]) {
    setValues((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'carId') {
        const nextCar = cars.find((c) => c.id === value);
        if (nextCar && !nextCar.colors.some((col) => col.name === prev.selectedColor)) {
          next.selectedColor = nextCar.colors[0].name;
        }
      }
      if (touched[field]) {
        const nextErrors = validateBookingForm(next);
        setErrors((errPrev) => ({
          ...errPrev,
          [field]: nextErrors[field],
        }));
      }
      return next;
    });
    setSubmitError(null);
  }

  function handleBlur(field: keyof BookingFormValues) {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const nextErrors = validateBookingForm(values);
    setErrors((prev) => ({ ...prev, [field]: nextErrors[field] }));
  }

  async function handleSignInClick() {
    const signedInUser = await signInWithGoogle();
    if (signedInUser) {
      setValues((prev) => ({
        ...prev,
        customerName: prev.customerName.trim() ? prev.customerName : signedInUser.displayName || '',
        customerEmail: prev.customerEmail.trim() ? prev.customerEmail : signedInUser.email || '',
      }));
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitError(null);

    const validationErrors = validateBookingForm(values);
    setErrors(validationErrors);
    setTouched({
      customerName: true,
      contactPhone: true,
      customerEmail: true,
      carId: true,
      selectedColor: true,
      preferredDate: true,
      preferredTime: true,
      notes: true,
    });

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    if (
      bookedSlots.includes(values.preferredTime) ||
      isTimeSlotPast(values.preferredDate, values.preferredTime)
    ) {
      const msg = bookedSlots.includes(values.preferredTime)
        ? 'That time slot is already booked. Please select an upcoming available time.'
        : 'That time slot has already passed. Please select an upcoming available time.';
      setErrors((prev) => ({ ...prev, preferredTime: msg }));
      setSubmitError(msg);
      return;
    }

    if (!isSelectedAvailable) {
      setSubmitError('This vehicle is currently reserved. Please select another available model.');
      return;
    }

    if (!user) {
      setSubmitError('Please sign in with Google below so your booking is saved to your account.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createTestDriveBooking(values);
      setBookedSlots((prev) =>
        prev.includes(created.preferredTime) ? prev : [...prev, created.preferredTime],
      );
      setConfirmedBooking(created);
      onBookingCreated(created);
    } catch (error) {
      setSubmitError(getReadableErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  function handleBookAnother() {
    setConfirmedBooking(null);
    setValues((prev) => ({
      ...prev,
      notes: '',
      preferredDate: getDateDaysFromNow(1),
    }));
    setErrors({});
    setTouched({});
    setSubmitError(null);
  }

  const confirmedCar = confirmedBooking
    ? cars.find((c) => c.id === confirmedBooking.carId) ?? selectedCar
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="bg-white border border-[#E6E6E2] w-full max-w-2xl max-h-[92vh] overflow-y-auto my-auto">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-[#E6E6E2] px-6 py-4 flex items-center justify-between gap-4">
          <h2
            id="booking-modal-title"
            className="font-display text-lg font-semibold tracking-tight text-[#141619]"
          >
            {confirmedBooking ? 'Booking Confirmed' : 'Book a Test Drive'}
          </h2>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close booking dialog"
            className="w-9 h-9 inline-flex items-center justify-center text-[#5A6068] hover:text-[#141619] hover:bg-[#F3F2EE] transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Confirmation Receipt State */}
        {confirmedBooking && confirmedCar ? (
          <div className="p-6 sm:p-8">
            <div className="flex items-start gap-3 pb-6 border-b border-[#EFEFEA] mb-6">
              <CheckCircle2 className="w-6 h-6 text-[#1D5B4C] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h3 className="font-display text-xl font-semibold text-[#141619]">
                  Your test drive request is confirmed
                </h3>
                <p className="text-sm text-[#5A6068] mt-1">
                  A specialist will prepare the {confirmedBooking.carBrand} {confirmedBooking.carModel} ahead of your appointment.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-5 p-4 bg-[#F8F8F6] border border-[#E6E6E2] mb-6">
              <div className="w-full sm:w-40 aspect-[4/3] bg-[#ECEBE6] shrink-0 overflow-hidden">
                <CarImage
                  src={confirmedCar.imageUrl}
                  alt={`${confirmedBooking.carBrand} ${confirmedBooking.carModel}`}
                  brand={confirmedBooking.carBrand}
                  model={confirmedBooking.carModel}
                />
              </div>
              <div className="flex-1 flex flex-col justify-between min-w-0">
                <div>
                  <p className="font-mono text-xs text-[#5A6068] mb-1">
                    Reference {confirmedBooking.bookingRef}
                  </p>
                  <p className="font-display text-lg font-semibold text-[#141619]">
                    {confirmedBooking.carBrand} {confirmedBooking.carModel}
                  </p>
                  <p className="text-xs text-[#5A6068] mt-0.5">
                    Exterior: {confirmedBooking.selectedColor} ·{' '}
                    <span className="font-mono tabular-nums">
                      {formatCurrency(confirmedBooking.carPrice)}
                    </span>
                  </p>
                </div>
                <div className="mt-3">
                  <StatusLabel status={confirmedBooking.status} />
                </div>
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm pb-6 border-b border-[#EFEFEA] mb-6">
              <div>
                <dt className="text-xs text-[#7A8088] mb-0.5">Selected Vehicle</dt>
                <dd className="font-medium text-[#141619]">
                  {confirmedBooking.carBrand} {confirmedBooking.carModel}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#7A8088] mb-0.5">Preferred Date & Time</dt>
                <dd className="font-medium text-[#141619] tabular-nums">
                  {formatReadableDate(confirmedBooking.preferredDate)} · {confirmedBooking.preferredTime}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#7A8088] mb-0.5">Customer Name</dt>
                <dd className="font-medium text-[#141619]">{confirmedBooking.customerName}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#7A8088] mb-0.5">Contact Phone</dt>
                <dd className="font-medium text-[#141619] tabular-nums">
                  {confirmedBooking.contactPhone}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#7A8088] mb-0.5">Email Address</dt>
                <dd className="font-medium text-[#141619]">{confirmedBooking.customerEmail}</dd>
              </div>
            </dl>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewMyBookings();
                }}
                className="flex-1 py-3 px-5 text-sm font-medium bg-[#141619] text-white hover:bg-[#B4532A] transition-colors cursor-pointer"
              >
                View My Bookings
              </button>
              <button
                type="button"
                onClick={handleBookAnother}
                className="py-3 px-5 text-sm font-medium border border-[#E6E6E2] text-[#141619] hover:border-[#141619] transition-colors cursor-pointer"
              >
                Book Another
              </button>
              <button
                type="button"
                onClick={onClose}
                className="py-3 px-5 text-sm font-medium text-[#5A6068] hover:text-[#141619] transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* Booking Form */
          <form onSubmit={handleSubmit} noValidate className="p-6 sm:p-8 space-y-6">
            {/* Selected Vehicle Preview */}
            <div className="flex items-center gap-4 p-3.5 bg-[#F8F8F6] border border-[#E6E6E2]">
              <div className="w-24 aspect-[4/3] bg-[#ECEBE6] shrink-0 overflow-hidden">
                <CarImage
                  src={selectedCar.imageUrl}
                  alt={`${selectedCar.brand} ${selectedCar.model}`}
                  brand={selectedCar.brand}
                  model={selectedCar.model}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-[#5A6068]">
                  {selectedCar.year} · {selectedCar.fuelType}
                </p>
                <p className="font-display text-base font-semibold text-[#141619] truncate">
                  {selectedCar.brand} {selectedCar.model}
                </p>
                <p className="font-mono text-xs text-[#141619] tabular-nums mt-0.5">
                  {formatCurrency(selectedCar.price)}
                </p>
              </div>
              <span
                className={`text-xs font-medium shrink-0 ${
                  isSelectedAvailable ? 'text-[#1D5B4C]' : 'text-[#8C5214]'
                }`}
              >
                {isSelectedAvailable ? 'Available' : 'Reserved'}
              </span>
            </div>

            {/* Selected Car Model & Color */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="booking-car"
                  className="block text-xs font-medium text-[#141619] mb-1.5"
                >
                  Selected Car Model *
                </label>
                <select
                  id="booking-car"
                  value={values.carId}
                  onChange={(e) => updateField('carId', e.target.value)}
                  onBlur={() => handleBlur('carId')}
                  aria-invalid={Boolean(errors.carId)}
                  className={`w-full h-11 px-3 bg-white border text-sm text-[#141619] focus:outline-none ${
                    errors.carId
                      ? 'border-[#8E2A2A] focus:border-[#8E2A2A]'
                      : 'border-[#E6E6E2] focus:border-[#141619]'
                  }`}
                >
                  {cars.map((car) => {
                    const avail =
                      availabilityMap[car.id] !== undefined
                        ? availabilityMap[car.id]
                        : car.defaultAvailable;
                    return (
                      <option key={car.id} value={car.id}>
                        {car.brand} {car.model} — {formatCurrency(car.price)}
                        {avail ? '' : ' (Reserved)'}
                      </option>
                    );
                  })}
                </select>
                {errors.carId && (
                  <p role="alert" className="mt-1 text-xs text-[#8E2A2A]">
                    {errors.carId}
                  </p>
                )}
              </div>

              <div>
                <span className="block text-xs font-medium text-[#141619] mb-1.5">
                  Exterior Color: <span className="font-normal text-[#5A6068]">{values.selectedColor}</span>
                </span>
                <div className="h-11 flex items-center gap-2.5 px-3 border border-[#E6E6E2] bg-white">
                  {selectedCar.colors.map((col) => {
                    const active = values.selectedColor === col.name;
                    return (
                      <button
                        key={col.name}
                        type="button"
                        onClick={() => updateField('selectedColor', col.name)}
                        title={col.name}
                        aria-label={`Choose ${col.name}`}
                        aria-pressed={active}
                        className={`w-6 h-6 rounded-full border transition-all cursor-pointer ${
                          active
                            ? 'border-[#141619] ring-1 ring-[#141619] ring-offset-2'
                            : 'border-[#C9C9C4] hover:border-[#5A6068]'
                        }`}
                        style={{ backgroundColor: col.hex }}
                      />
                    );
                  })}
                </div>
                {errors.selectedColor && (
                  <p role="alert" className="mt-1 text-xs text-[#8E2A2A]">
                    {errors.selectedColor}
                  </p>
                )}
              </div>
            </div>

            {/* Customer Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="booking-name"
                  className="block text-xs font-medium text-[#141619] mb-1.5"
                >
                  Customer Name *
                </label>
                <input
                  id="booking-name"
                  type="text"
                  autoComplete="name"
                  maxLength={100}
                  value={values.customerName}
                  onChange={(e) => updateField('customerName', e.target.value)}
                  onBlur={() => handleBlur('customerName')}
                  placeholder="Alex Morgan"
                  aria-invalid={Boolean(errors.customerName)}
                  className={`w-full h-11 px-3 bg-white border text-sm text-[#141619] placeholder:text-[#9A9FA6] focus:outline-none ${
                    errors.customerName
                      ? 'border-[#8E2A2A] focus:border-[#8E2A2A]'
                      : 'border-[#E6E6E2] focus:border-[#141619]'
                  }`}
                />
                {errors.customerName && (
                  <p role="alert" className="mt-1 text-xs text-[#8E2A2A]">
                    {errors.customerName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="booking-phone"
                  className="block text-xs font-medium text-[#141619] mb-1.5"
                >
                  Contact Phone *
                </label>
                <input
                  id="booking-phone"
                  type="tel"
                  autoComplete="tel"
                  maxLength={24}
                  value={values.contactPhone}
                  onChange={(e) => updateField('contactPhone', e.target.value)}
                  onBlur={() => handleBlur('contactPhone')}
                  placeholder="+1 (555) 234-5678"
                  aria-invalid={Boolean(errors.contactPhone)}
                  className={`w-full h-11 px-3 bg-white border text-sm text-[#141619] placeholder:text-[#9A9FA6] focus:outline-none tabular-nums ${
                    errors.contactPhone
                      ? 'border-[#8E2A2A] focus:border-[#8E2A2A]'
                      : 'border-[#E6E6E2] focus:border-[#141619]'
                  }`}
                />
                {errors.contactPhone && (
                  <p role="alert" className="mt-1 text-xs text-[#8E2A2A]">
                    {errors.contactPhone}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="booking-email"
                className="block text-xs font-medium text-[#141619] mb-1.5"
              >
                Email Address *
              </label>
              <input
                id="booking-email"
                type="email"
                autoComplete="email"
                maxLength={120}
                value={values.customerEmail}
                onChange={(e) => updateField('customerEmail', e.target.value)}
                onBlur={() => handleBlur('customerEmail')}
                placeholder="alex.morgan@example.com"
                aria-invalid={Boolean(errors.customerEmail)}
                className={`w-full h-11 px-3 bg-white border text-sm text-[#141619] placeholder:text-[#9A9FA6] focus:outline-none ${
                  errors.customerEmail
                    ? 'border-[#8E2A2A] focus:border-[#8E2A2A]'
                    : 'border-[#E6E6E2] focus:border-[#141619]'
                }`}
              />
              {errors.customerEmail && (
                <p role="alert" className="mt-1 text-xs text-[#8E2A2A]">
                  {errors.customerEmail}
                </p>
              )}
            </div>

            {/* Preferred Date & Visual Time Slot Picker */}
            <div className="space-y-4">
              <div className="max-w-xs">
                <label
                  htmlFor="booking-date"
                  className="block text-xs font-medium text-[#141619] mb-1.5"
                >
                  Preferred Test Drive Date *
                </label>
                <div className="relative">
                  <Calendar
                    className="w-4 h-4 text-[#5A6068] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="booking-date"
                    type="date"
                    min={getTodayDateInputValue()}
                    value={values.preferredDate}
                    onChange={(e) => updateField('preferredDate', e.target.value)}
                    onBlur={() => handleBlur('preferredDate')}
                    aria-invalid={Boolean(errors.preferredDate)}
                    className={`w-full h-11 pl-10 pr-3 bg-white border text-sm text-[#141619] tabular-nums focus:outline-none ${
                      errors.preferredDate
                        ? 'border-[#8E2A2A] focus:border-[#8E2A2A]'
                        : 'border-[#E6E6E2] focus:border-[#141619]'
                    }`}
                  />
                </div>
                {errors.preferredDate && (
                  <p role="alert" className="mt-1 text-xs text-[#8E2A2A]">
                    {errors.preferredDate}
                  </p>
                )}
              </div>

              <TimeSlotPicker
                selectedDate={values.preferredDate}
                selectedTime={
                  bookedSlots.includes(values.preferredTime) ||
                  isTimeSlotPast(values.preferredDate, values.preferredTime)
                    ? ''
                    : values.preferredTime
                }
                bookedSlots={bookedSlots}
                loading={slotsLoading}
                error={slotsError}
                onRetry={() => void loadBookedSlots(values.carId, values.preferredDate)}
                onSelect={(slot) => {
                  updateField('preferredTime', slot);
                  setErrors((prev) => ({ ...prev, preferredTime: undefined }));
                }}
                validationError={errors.preferredTime}
              />
            </div>

            {/* Optional Notes */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="booking-notes"
                  className="text-xs font-medium text-[#141619]"
                >
                  Additional Notes (optional)
                </label>
                <span className="text-xs text-[#7A8088] tabular-nums">
                  {values.notes.length}/500
                </span>
              </div>
              <textarea
                id="booking-notes"
                rows={3}
                maxLength={500}
                value={values.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                onBlur={() => handleBlur('notes')}
                placeholder="Share any questions, trade-in details, or driving route preferences."
                className={`w-full p-3 bg-white border text-sm text-[#141619] placeholder:text-[#9A9FA6] focus:outline-none resize-y ${
                  errors.notes
                    ? 'border-[#8E2A2A] focus:border-[#8E2A2A]'
                    : 'border-[#E6E6E2] focus:border-[#141619]'
                }`}
              />
              {errors.notes && (
                <p role="alert" className="mt-1 text-xs text-[#8E2A2A]">
                  {errors.notes}
                </p>
              )}
            </div>

            {/* Sign-in Prompt if not authenticated */}
            {!user && (
              <div className="p-4 bg-[#F8F8F6] border border-[#E6E6E2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-[#5A6068] leading-relaxed">
                  Sign in with Google to save this appointment securely under <strong className="text-[#141619]">My Bookings</strong>. Your form entries will be preserved.
                </p>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleSignInClick}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium bg-white border border-[#141619] text-[#141619] hover:bg-[#141619] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  {authBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>Sign in with Google</span>
                </button>
              </div>
            )}

            {(submitError || authError) && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 bg-[#FDF4F3] border border-[#E2C2BC] text-xs text-[#8E2A2A]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{submitError || authError}</span>
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="py-3 px-5 text-sm font-medium border border-[#E6E6E2] text-[#141619] hover:border-[#141619] transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !isSelectedAvailable}
                className="inline-flex items-center justify-center gap-2 py-3 px-6 text-sm font-medium bg-[#141619] text-white hover:bg-[#B4532A] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>{submitting ? 'Submitting Booking...' : 'Submit Booking'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
