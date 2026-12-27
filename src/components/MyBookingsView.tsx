import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Calendar,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import {
  type CarModel,
  type TestDriveBooking,
  type TimeSlot,
} from '../types.ts';
import { formatCurrency } from '../data/cars.ts';
import { useAuth } from '../context/AuthContext.tsx';
import {
  cancelBooking,
  fetchBookedSlotsForCarDate,
  fetchUserBookings,
  rescheduleBooking,
} from '../lib/bookingService.ts';
import { getReadableErrorMessage } from '../lib/firebase.ts';
import {
  formatReadableDate,
  getTodayDateInputValue,
  isTimeSlotPast,
  validateRescheduleFields,
} from '../lib/validation.ts';
import { CarImage } from './CarImage.tsx';
import { StatusLabel } from './StatusLabel.tsx';
import { TimeSlotPicker } from './TimeSlotPicker.tsx';

interface MyBookingsViewProps {
  cars: CarModel[];
  refreshSignal: number;
  onBrowseShowroom: () => void;
  onBookDrive: () => void;
}

export function MyBookingsView({
  cars,
  refreshSignal,
  onBrowseShowroom,
  onBookDrive,
}: MyBookingsViewProps) {
  const { user, authReady, authBusy, authError, signInWithGoogle, signOutUser } = useAuth();

  const [bookings, setBookings] = useState<TestDriveBooking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState<TimeSlot>('10:30 AM');
  const [editNotes, setEditNotes] = useState('');
  const [editErrors, setEditErrors] = useState<{
    preferredDate?: string;
    preferredTime?: string;
    notes?: string;
  }>({});
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [editBookedSlots, setEditBookedSlots] = useState<TimeSlot[]>([]);
  const [editSlotsLoading, setEditSlotsLoading] = useState(false);
  const [editSlotsError, setEditSlotsError] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!user) {
      setBookings([]);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const items = await fetchUserBookings(user.uid);
      setBookings(items);
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authReady) return;
    void loadBookings();
  }, [authReady, loadBookings, refreshSignal]);

  const loadEditSlots = useCallback(async (booking: TestDriveBooking, date: string) => {
    setEditSlotsLoading(true);
    setEditSlotsError(null);
    try {
      const taken = await fetchBookedSlotsForCarDate(booking.carId, date);
      // Exclude the booking's own current slot if keeping the same date
      const filtered =
        date === booking.preferredDate
          ? taken.filter((s) => s !== booking.preferredTime)
          : taken;
      setEditBookedSlots(filtered);
    } catch (err) {
      setEditSlotsError(getReadableErrorMessage(err));
    } finally {
      setEditSlotsLoading(false);
    }
  }, []);

  function startReschedule(booking: TestDriveBooking) {
    setEditingId(booking.id);
    setConfirmCancelId(null);
    setEditDate(booking.preferredDate);
    setEditTime(booking.preferredTime);
    setEditNotes(booking.notes);
    setEditErrors({});
    setFeedbackMessage(null);
    void loadEditSlots(booking, booking.preferredDate);
  }

  async function submitReschedule(event: FormEvent, booking: TestDriveBooking) {
    event.preventDefault();
    const errs = validateRescheduleFields(editDate, editTime, editNotes);
    if (
      editBookedSlots.includes(editTime) ||
      isTimeSlotPast(editDate, editTime)
    ) {
      errs.preferredTime = editBookedSlots.includes(editTime)
        ? 'That slot is already booked. Please choose another available time.'
        : 'That slot has already passed. Please choose an upcoming time.';
    }
    setEditErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setActionBusyId(booking.id);
    setError(null);
    try {
      await rescheduleBooking(booking, editDate, editTime, editNotes);
      setBookings((prev) =>
        prev.map((item) =>
          item.id === booking.id
            ? {
                ...item,
                preferredDate: editDate,
                preferredTime: editTime,
                notes: editNotes.trim(),
                updatedAtMs: Date.now(),
              }
            : item,
        ),
      );
      setEditingId(null);
      setFeedbackMessage('Appointment schedule updated.');
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleConfirmCancel(booking: TestDriveBooking) {
    setActionBusyId(booking.id);
    setError(null);
    try {
      await cancelBooking(booking);
      setBookings((prev) =>
        prev.map((item) =>
          item.id === booking.id
            ? { ...item, status: 'cancelled', updatedAtMs: Date.now() }
            : item,
        ),
      );
      setConfirmCancelId(null);
      setFeedbackMessage('Booking cancelled.');
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setActionBusyId(null);
    }
  }

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E6E6E2] mb-8">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#141619]">
            My Bookings
          </h1>
          <p className="text-sm text-[#5A6068] mt-1">
            Review your upcoming test drive appointments, reschedule dates, or cancel a reservation.
          </p>
        </div>

        {user && (
          <div className="flex items-center gap-4 text-xs text-[#5A6068]">
            <span className="truncate max-w-[200px]" title={user.email ?? undefined}>
              {user.email}
            </span>
            <button
              type="button"
              onClick={() => void loadBookings()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 text-[#141619] hover:text-[#B4532A] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => void signOutUser()}
              disabled={authBusy}
              className="inline-flex items-center gap-1.5 text-[#5A6068] hover:text-[#141619] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        )}
      </div>

      {/* Auth initializing */}
      {!authReady ? (
        <div className="py-16 flex items-center justify-center gap-2 text-sm text-[#5A6068]">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Checking account session...</span>
        </div>
      ) : !user ? (
        /* Signed Out Gate */
        <div className="bg-white border border-[#E6E6E2] px-6 py-16 text-center max-w-lg mx-auto">
          <h2 className="font-display text-xl font-semibold text-[#141619] mb-2">
            Sign in to view your bookings
          </h2>
          <p className="text-sm text-[#5A6068] leading-relaxed mb-6">
            Customer test drive details are private to your account. Sign in with Google to access or manage your scheduled appointments.
          </p>
          {authError && (
            <p role="alert" className="text-xs text-[#8E2A2A] mb-4">
              {authError}
            </p>
          )}
          <div className="flex flex-col sm:flex-row justify-center gap-3">
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void signInWithGoogle()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium bg-[#141619] text-white hover:bg-[#B4532A] transition-colors cursor-pointer disabled:opacity-60"
            >
              {authBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogIn className="w-4 h-4" aria-hidden="true" />
              )}
              <span>Sign in with Google</span>
            </button>
            <button
              type="button"
              onClick={onBrowseShowroom}
              className="px-6 py-3 text-sm font-medium border border-[#E6E6E2] text-[#141619] hover:border-[#141619] transition-colors cursor-pointer"
            >
              Browse Showroom
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {feedbackMessage && (
            <div
              role="status"
              className="bg-white border border-[#C6DDD5] px-4 py-3 text-sm text-[#1D5B4C] flex items-center justify-between"
            >
              <span>{feedbackMessage}</span>
              <button
                type="button"
                onClick={() => setFeedbackMessage(null)}
                className="text-xs underline underline-offset-4 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="bg-[#FDF4F3] border border-[#E2C2BC] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-[#8E2A2A]"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={() => void loadBookings()}
                className="text-xs font-semibold underline underline-offset-4 cursor-pointer"
              >
                Try Again
              </button>
            </div>
          )}

          {loading ? (
            <div className="space-y-4" aria-busy="true" aria-label="Loading your bookings">
              {[0, 1].map((idx) => (
                <div key={idx} className="bg-white border border-[#E6E6E2] p-6 animate-pulse flex flex-col sm:flex-row gap-6">
                  <div className="w-full sm:w-44 aspect-[4/3] bg-[#ECEBE6] shrink-0" />
                  <div className="flex-1 space-y-3">
                    <div className="h-3 w-32 bg-[#ECEBE6]" />
                    <div className="h-6 w-52 bg-[#ECEBE6]" />
                    <div className="h-4 w-64 bg-[#F3F2EE]" />
                  </div>
                </div>
              ))}
            </div>
          ) : bookings.length === 0 ? (
            <div className="bg-white border border-[#E6E6E2] px-6 py-16 text-center">
              <Calendar className="w-8 h-8 text-[#7A8088] mx-auto mb-3" strokeWidth={1.5} aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-[#141619] mb-2">
                No test drive bookings yet
              </h2>
              <p className="text-sm text-[#5A6068] max-w-sm mx-auto mb-6">
                Explore the showroom to compare models and book your first private test drive appointment.
              </p>
              <button
                type="button"
                onClick={onBookDrive}
                className="px-6 py-2.5 text-sm font-medium bg-[#141619] text-white hover:bg-[#B4532A] transition-colors cursor-pointer"
              >
                Book a Test Drive
              </button>
            </div>
          ) : (
            bookings.map((booking) => {
              const car = cars.find((c) => c.id === booking.carId);
              const canModify =
                booking.status === 'pending' || booking.status === 'confirmed';
              const isEditing = editingId === booking.id;
              const isBusy = actionBusyId === booking.id;

              return (
                <article
                  key={booking.id}
                  className="bg-white border border-[#E6E6E2] p-5 sm:p-6"
                >
                  <div className="flex flex-col md:flex-row gap-6">
                    <div className="w-full md:w-48 aspect-[4/3] bg-[#ECEBE6] shrink-0 overflow-hidden">
                      <CarImage
                        src={car?.imageUrl ?? ''}
                        alt={`${booking.carBrand} ${booking.carModel}`}
                        brand={booking.carBrand}
                        model={booking.carModel}
                      />
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                          <span className="font-mono text-xs text-[#5A6068]">
                            {booking.bookingRef}
                            {booking.isSampleData ? ' · Sample' : ''}
                          </span>
                          <StatusLabel status={booking.status} />
                        </div>

                        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                          <h2 className="font-display text-xl font-semibold text-[#141619]">
                            {booking.carBrand} {booking.carModel}
                          </h2>
                          <span className="font-mono text-sm font-medium text-[#141619] tabular-nums">
                            {formatCurrency(booking.carPrice)}
                          </span>
                        </div>

                        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs py-3 border-y border-[#EFEFEA]">
                          <div>
                            <dt className="text-[#7A8088] mb-0.5">Appointment</dt>
                            <dd className="text-[#141619] font-medium tabular-nums">
                              {formatReadableDate(booking.preferredDate)} · {booking.preferredTime}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#7A8088] mb-0.5">Exterior Color</dt>
                            <dd className="text-[#141619] font-medium">{booking.selectedColor}</dd>
                          </div>
                          <div>
                            <dt className="text-[#7A8088] mb-0.5">Contact</dt>
                            <dd className="text-[#141619] font-medium tabular-nums">
                              {booking.contactPhone}
                            </dd>
                          </div>
                        </dl>

                        {booking.notes && !isEditing && (
                          <p className="mt-3 text-xs text-[#5A6068] leading-relaxed">
                            Note: {booking.notes}
                          </p>
                        )}
                      </div>

                      {canModify && !isEditing && (
                        <div className="mt-4 flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => startReschedule(booking)}
                            className="px-4 py-2 text-xs font-medium border border-[#E6E6E2] text-[#141619] hover:border-[#141619] transition-colors cursor-pointer disabled:opacity-50"
                          >
                            Reschedule
                          </button>

                          {confirmCancelId === booking.id ? (
                            <div className="inline-flex items-center gap-2 text-xs">
                              <span className="text-[#8E2A2A] font-medium">Cancel this appointment?</span>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleConfirmCancel(booking)}
                                className="px-3 py-1.5 bg-[#8E2A2A] text-white font-medium hover:bg-[#722121] cursor-pointer disabled:opacity-50"
                              >
                                {isBusy ? 'Cancelling...' : 'Yes, Cancel'}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmCancelId(null)}
                                className="px-2 py-1.5 text-[#5A6068] hover:text-[#141619] cursor-pointer"
                              >
                                Keep
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmCancelId(booking.id)}
                              className="px-3 py-2 text-xs font-medium text-[#8E2A2A] hover:underline underline-offset-4 cursor-pointer disabled:opacity-50"
                            >
                              Cancel Booking
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Inline Reschedule Form */}
                  {isEditing && (
                    <form
                      onSubmit={(e) => void submitReschedule(e, booking)}
                      className="mt-5 pt-5 border-t border-[#E6E6E2] space-y-4"
                      noValidate
                    >
                      <div className="max-w-xs">
                        <label className="block text-xs font-medium text-[#141619] mb-1">
                          New Date
                        </label>
                        <input
                          type="date"
                          min={getTodayDateInputValue()}
                          value={editDate}
                          onChange={(e) => {
                            const nextDate = e.target.value;
                            setEditDate(nextDate);
                            void loadEditSlots(booking, nextDate);
                          }}
                          className="w-full h-10 px-3 bg-white border border-[#E6E6E2] text-sm tabular-nums focus:outline-none focus:border-[#141619]"
                        />
                        {editErrors.preferredDate && (
                          <p role="alert" className="text-xs text-[#8E2A2A] mt-1">
                            {editErrors.preferredDate}
                          </p>
                        )}
                      </div>
                      <TimeSlotPicker
                        selectedDate={editDate}
                        selectedTime={
                          editBookedSlots.includes(editTime) ||
                          isTimeSlotPast(editDate, editTime)
                            ? ''
                            : editTime
                        }
                        bookedSlots={editBookedSlots}
                        loading={editSlotsLoading}
                        error={editSlotsError}
                        onRetry={() => void loadEditSlots(booking, editDate)}
                        onSelect={(slot) => {
                          setEditTime(slot);
                          setEditErrors((prev) => ({ ...prev, preferredTime: undefined }));
                        }}
                        validationError={editErrors.preferredTime}
                      />
                      <div>
                        <label className="block text-xs font-medium text-[#141619] mb-1">
                          Updated Notes ({editNotes.length}/500)
                        </label>
                        <textarea
                          rows={2}
                          maxLength={500}
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          className="w-full p-2.5 bg-white border border-[#E6E6E2] text-sm focus:outline-none focus:border-[#141619]"
                        />
                        {editErrors.notes && (
                          <p role="alert" className="text-xs text-[#8E2A2A] mt-1">
                            {editErrors.notes}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="submit"
                          disabled={isBusy}
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#141619] text-white hover:bg-[#B4532A] cursor-pointer disabled:opacity-60"
                        >
                          {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          <span>Save Schedule</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setEditingId(null)}
                          className="px-4 py-2 text-xs font-medium text-[#5A6068] hover:text-[#141619] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
