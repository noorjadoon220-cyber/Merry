import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Database,
  Loader2,
  LogIn,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  type BookingStatus,
  type CarModel,
  type TestDriveBooking,
} from '../types.ts';
import { formatCurrency } from '../data/cars.ts';
import { useAuth } from '../context/AuthContext.tsx';
import {
  adminDeleteBooking,
  adminUpdateBookingStatus,
  fetchAllBookingsAdmin,
  seedSampleBookingsAdmin,
  setCarAvailability,
} from '../lib/bookingService.ts';
import { getReadableErrorMessage } from '../lib/firebase.ts';
import { formatReadableDate } from '../lib/validation.ts';
import { CarImage } from './CarImage.tsx';
import { StatusLabel } from './StatusLabel.tsx';

interface AdminPanelViewProps {
  cars: CarModel[];
  availabilityMap: Record<string, boolean>;
  onAvailabilityChanged: (carId: string, available: boolean) => void;
  onGoToMyBookings: () => void;
  onGoToShowroom: () => void;
}

type AdminTab = 'bookings' | 'inventory';
type StatusFilter = 'all' | BookingStatus;

export function AdminPanelView({
  cars,
  availabilityMap,
  onAvailabilityChanged,
  onGoToMyBookings,
  onGoToShowroom,
}: AdminPanelViewProps) {
  const { user, authReady, isAdmin, authBusy, authError, signInWithGoogle } = useAuth();

  const [tab, setTab] = useState<AdminTab>('bookings');
  const [bookings, setBookings] = useState<TestDriveBooking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [busyCarId, setBusyCarId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  const loadBookings = useCallback(async () => {
    if (!user || !isAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const all = await fetchAllBookingsAdmin();
      setBookings(all);
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (authReady && user && isAdmin) {
      void loadBookings();
    }
  }, [authReady, user, isAdmin, loadBookings]);

  const counts = useMemo(() => {
    return {
      total: bookings.length,
      pending: bookings.filter((b) => b.status === 'pending').length,
      confirmed: bookings.filter((b) => b.status === 'confirmed').length,
      completed: bookings.filter((b) => b.status === 'completed').length,
      cancelled: bookings.filter((b) => b.status === 'cancelled').length,
    };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (q) {
        const hay = `${b.bookingRef} ${b.customerName} ${b.customerEmail} ${b.carBrand} ${b.carModel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, statusFilter, searchQuery]);

  async function handleStatusChange(booking: TestDriveBooking, nextStatus: BookingStatus) {
    setBusyBookingId(booking.id);
    setError(null);
    setNotice(null);
    try {
      await adminUpdateBookingStatus(booking, nextStatus);
      setBookings((prev) =>
        prev.map((item) =>
          item.id === booking.id
            ? { ...item, status: nextStatus, updatedAtMs: Date.now() }
            : item,
        ),
      );
      setNotice(`Booking status updated to ${nextStatus}.`);
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setBusyBookingId(null);
    }
  }

  async function handleDeleteBooking(booking: TestDriveBooking) {
    setBusyBookingId(booking.id);
    setError(null);
    setNotice(null);
    try {
      await adminDeleteBooking(booking);
      setBookings((prev) => prev.filter((item) => item.id !== booking.id));
      setConfirmDeleteId(null);
      setNotice('Booking deleted.');
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setBusyBookingId(null);
    }
  }

  async function handleLoadSampleBookings() {
    setSeeding(true);
    setError(null);
    setNotice(null);
    try {
      const added = await seedSampleBookingsAdmin();
      await loadBookings();
      setNotice(
        added > 0
          ? `Loaded ${added} fictional sample bookings.`
          : 'Sample bookings are already loaded.',
      );
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setSeeding(false);
    }
  }

  async function handleToggleAvailability(carId: string, nextAvailable: boolean) {
    setBusyCarId(carId);
    setError(null);
    setNotice(null);
    try {
      await setCarAvailability(carId, nextAvailable);
      onAvailabilityChanged(carId, nextAvailable);
      setNotice(`Vehicle marked as ${nextAvailable ? 'Available' : 'Reserved'}.`);
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setBusyCarId(null);
    }
  }

  if (!authReady) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-16 flex items-center justify-center gap-2 text-sm text-[#5A6068]">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Loading admin panel...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-[#E6E6E2] p-8 text-center">
          <h1 className="font-display text-xl font-semibold text-[#141619] mb-2">
            Admin Panel Sign-In
          </h1>
          <p className="text-sm text-[#5A6068] mb-6 leading-relaxed">
            Sign in with your dealership administrator Google account to manage customer test drive bookings and vehicle availability.
          </p>
          {authError && (
            <p role="alert" className="text-xs text-[#8E2A2A] mb-4">
              {authError}
            </p>
          )}
          <button
            type="button"
            disabled={authBusy}
            onClick={() => void signInWithGoogle()}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium bg-[#141619] text-white hover:bg-[#B4532A] transition-colors cursor-pointer disabled:opacity-60"
          >
            {authBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
            <span>Sign in with Google</span>
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-[#E6E6E2] p-8 text-center">
          <ShieldAlert className="w-8 h-8 text-[#8C5214] mx-auto mb-3" strokeWidth={1.5} aria-hidden="true" />
          <h1 className="font-display text-xl font-semibold text-[#141619] mb-2">
            Administrator access required
          </h1>
          <p className="text-sm text-[#5A6068] mb-6 leading-relaxed">
            You are signed in as <strong className="text-[#141619]">{user.email}</strong>, which does not have dealership admin permissions. You can still view and manage your own appointments under My Bookings.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3">
            <button
              type="button"
              onClick={onGoToMyBookings}
              className="px-5 py-2.5 text-sm font-medium bg-[#141619] text-white hover:bg-[#B4532A] cursor-pointer"
            >
              Go to My Bookings
            </button>
            <button
              type="button"
              onClick={onGoToShowroom}
              className="px-5 py-2.5 text-sm font-medium border border-[#E6E6E2] text-[#141619] hover:border-[#141619] cursor-pointer"
            >
              Return to Showroom
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E6E6E2] mb-8">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#141619]">
            Admin Panel
          </h1>
          <p className="text-sm text-[#5A6068] mt-1">
            Review incoming test drive requests, update booking statuses, and control showroom vehicle availability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleLoadSampleBookings()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-white border border-[#E6E6E2] text-[#141619] hover:border-[#141619] cursor-pointer disabled:opacity-60"
          >
            {seeding ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Database className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>Load Sample Bookings</span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadBookings()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#141619] text-white hover:bg-[#2A2E33] cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 4 Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E6E6E2] bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#E6E6E2] mb-8">
        <div className="p-5">
          <p className="text-xs text-[#5A6068] mb-1">Total Bookings</p>
          <p className="font-display text-2xl font-semibold text-[#141619] tabular-nums">
            {counts.total}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#5A6068] mb-1">Pending Review</p>
          <p className="font-display text-2xl font-semibold text-[#8C5214] tabular-nums">
            {counts.pending}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#5A6068] mb-1">Confirmed Drives</p>
          <p className="font-display text-2xl font-semibold text-[#1D5B4C] tabular-nums">
            {counts.confirmed}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#5A6068] mb-1">Completed</p>
          <p className="font-display text-2xl font-semibold text-[#2B4366] tabular-nums">
            {counts.completed}
          </p>
        </div>
      </div>

      {/* Notices & Errors */}
      {notice && (
        <div
          role="status"
          className="mb-6 bg-white border border-[#C6DDD5] px-4 py-3 text-sm text-[#1D5B4C] flex items-center justify-between"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs underline underline-offset-4 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="mb-6 bg-[#FDF4F3] border border-[#E2C2BC] px-4 py-3 flex items-center justify-between gap-3 text-sm text-[#8E2A2A]"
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
            Retry
          </button>
        </div>
      )}

      {/* Primary Section Tabs */}
      <div className="flex items-center gap-1 border-b border-[#E6E6E2] mb-6" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'bookings'}
          onClick={() => setTab('bookings')}
          className={`px-4 py-3 text-sm font-medium border-b-2 -mb-[1px] transition-colors cursor-pointer ${
            tab === 'bookings'
              ? 'border-[#B4532A] text-[#141619]'
              : 'border-transparent text-[#5A6068] hover:text-[#141619]'
          }`}
        >
          Bookings ({bookings.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'inventory'}
          onClick={() => setTab('inventory')}
          className={`px-4 py-3 text-sm font-medium border-b-2 -mb-[1px] transition-colors cursor-pointer ${
            tab === 'inventory'
              ? 'border-[#B4532A] text-[#141619]'
              : 'border-transparent text-[#5A6068] hover:text-[#141619]'
          }`}
        >
          Inventory Availability ({cars.length})
        </button>
      </div>

      {tab === 'bookings' ? (
        <div>
          {/* Filter Controls */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-1 overflow-x-auto pb-1">
              {(
                [
                  { id: 'all', label: `All (${counts.total})` },
                  { id: 'pending', label: `Pending (${counts.pending})` },
                  { id: 'confirmed', label: `Confirmed (${counts.confirmed})` },
                  { id: 'completed', label: `Completed (${counts.completed})` },
                  { id: 'cancelled', label: `Cancelled (${counts.cancelled})` },
                ] as { id: StatusFilter; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStatusFilter(item.id)}
                  className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    statusFilter === item.id
                      ? 'bg-[#141619] text-white'
                      : 'text-[#5A6068] hover:bg-[#ECEBE6] hover:text-[#141619]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="relative max-w-xs w-full">
              <Search className="w-4 h-4 text-[#5A6068] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search customer, car, or ref"
                aria-label="Search bookings"
                className="w-full h-10 pl-9 pr-3 bg-white border border-[#E6E6E2] text-sm focus:outline-none focus:border-[#141619]"
              />
            </div>
          </div>

          {loading ? (
            <div className="bg-white border border-[#E6E6E2] p-10 text-center text-sm text-[#5A6068] flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Loading bookings...</span>
            </div>
          ) : filteredBookings.length === 0 ? (
            <div className="bg-white border border-[#E6E6E2] px-6 py-14 text-center">
              <h2 className="font-display text-lg font-semibold text-[#141619] mb-2">
                {bookings.length === 0 ? 'No bookings recorded yet' : 'No bookings match this filter'}
              </h2>
              <p className="text-sm text-[#5A6068] max-w-sm mx-auto mb-5">
                {bookings.length === 0
                  ? 'Submit a booking from the showroom or load fictional sample bookings to test dealership management.'
                  : 'Try selecting another status filter or clearing your search query.'}
              </p>
              {bookings.length === 0 && (
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => void handleLoadSampleBookings()}
                  className="px-5 py-2.5 text-sm font-medium bg-[#141619] text-white hover:bg-[#B4532A] cursor-pointer disabled:opacity-60"
                >
                  Load Sample Bookings
                </button>
              )}
            </div>
          ) : (
            <div className="bg-white border border-[#E6E6E2] overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse text-left">
                <thead>
                  <tr className="bg-[#F8F8F6] border-b border-[#E6E6E2] text-xs font-medium text-[#5A6068]">
                    <th className="py-3.5 px-4">Reference</th>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Vehicle</th>
                    <th className="py-3.5 px-4">Schedule</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEFEA] text-sm">
                  {filteredBookings.map((b) => {
                    const isBusy = busyBookingId === b.id;
                    return (
                      <tr key={b.id} className="hover:bg-[#FBFBF9]">
                        <td className="py-4 px-4 align-top">
                          <span className="font-mono text-xs font-medium text-[#141619]">
                            {b.bookingRef}
                          </span>
                          {b.isSampleData && (
                            <div className="text-[11px] text-[#7A8088] mt-0.5">Sample Data</div>
                          )}
                        </td>
                        <td className="py-4 px-4 align-top">
                          <p className="font-medium text-[#141619]">{b.customerName}</p>
                          <p className="text-xs text-[#5A6068]">{b.customerEmail}</p>
                          <p className="text-xs text-[#7A8088] tabular-nums">{b.contactPhone}</p>
                        </td>
                        <td className="py-4 px-4 align-top">
                          <p className="font-medium text-[#141619]">
                            {b.carBrand} {b.carModel}
                          </p>
                          <p className="text-xs text-[#5A6068]">
                            {b.selectedColor} ·{' '}
                            <span className="font-mono tabular-nums">{formatCurrency(b.carPrice)}</span>
                          </p>
                        </td>
                        <td className="py-4 px-4 align-top tabular-nums">
                          <p className="text-[#141619] font-medium">
                            {formatReadableDate(b.preferredDate)}
                          </p>
                          <p className="text-xs text-[#5A6068]">{b.preferredTime}</p>
                        </td>
                        <td className="py-4 px-4 align-top">
                          <StatusLabel status={b.status} />
                        </td>
                        <td className="py-4 px-4 align-top text-right">
                          <div className="inline-flex items-center gap-2 justify-end">
                            <select
                              aria-label={`Update status for ${b.bookingRef}`}
                              disabled={isBusy}
                              value={b.status}
                              onChange={(e) =>
                                void handleStatusChange(b, e.target.value as BookingStatus)
                              }
                              className="h-8 px-2 bg-white border border-[#E6E6E2] text-xs font-medium text-[#141619] focus:outline-none focus:border-[#141619] cursor-pointer disabled:opacity-50"
                            >
                              <option value="pending">Pending</option>
                              <option value="confirmed">Confirmed</option>
                              <option value="completed">Completed</option>
                              <option value="cancelled">Cancelled</option>
                            </select>

                            {confirmDeleteId === b.id ? (
                              <div className="inline-flex items-center gap-1.5 text-xs">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleDeleteBooking(b)}
                                  className="px-2.5 py-1 bg-[#8E2A2A] text-white font-medium cursor-pointer"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-1.5 py-1 text-[#5A6068] hover:text-[#141619] cursor-pointer"
                                >
                                  No
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteId(b.id)}
                                aria-label={`Delete booking ${b.bookingRef}`}
                                className="p-1.5 text-[#7A8088] hover:text-[#8E2A2A] cursor-pointer disabled:opacity-50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* Inventory Availability Tab */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {cars.map((car) => {
            const isAvailable =
              availabilityMap[car.id] !== undefined
                ? availabilityMap[car.id]
                : car.defaultAvailable;
            const isBusy = busyCarId === car.id;
            return (
              <div
                key={car.id}
                className="bg-white border border-[#E6E6E2] p-5 flex flex-col gap-4"
              >
                <div className="flex items-center gap-4">
                  <div className="w-24 aspect-[4/3] bg-[#ECEBE6] shrink-0 overflow-hidden">
                    <CarImage
                      src={car.imageUrl}
                      alt={`${car.brand} ${car.model}`}
                      brand={car.brand}
                      model={car.model}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-[#5A6068]">{car.bodyStyle} · {car.fuelType}</p>
                    <h3 className="font-display text-base font-semibold text-[#141619] truncate">
                      {car.brand} {car.model}
                    </h3>
                    <p className="font-mono text-xs text-[#141619] tabular-nums mt-0.5">
                      {formatCurrency(car.price)}
                    </p>
                  </div>
                </div>
                <div className="pt-3 border-t border-[#EFEFEA] flex items-center justify-between gap-3">
                  <span
                    className={`text-xs font-semibold ${
                      isAvailable ? 'text-[#1D5B4C]' : 'text-[#8C5214]'
                    }`}
                  >
                    {isAvailable ? 'Available for Booking' : 'Reserved'}
                  </span>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleToggleAvailability(car.id, !isAvailable)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium border border-[#E6E6E2] text-[#141619] hover:border-[#141619] cursor-pointer disabled:opacity-50"
                  >
                    {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{isAvailable ? 'Mark Reserved' : 'Mark Available'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
