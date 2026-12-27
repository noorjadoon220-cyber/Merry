import { useCallback, useEffect, useState } from 'react';
import { CAR_CATALOG, getCarById } from './data/cars.ts';
import { fetchCarAvailabilityMap } from './lib/bookingService.ts';
import { getReadableErrorMessage } from './lib/firebase.ts';
import type { AppView, CarModel } from './types.ts';
import { AuthProvider } from './context/AuthContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Navbar } from './components/Navbar.tsx';
import { ShowroomView } from './components/ShowroomView.tsx';
import { CompareView } from './components/CompareView.tsx';
import { MyBookingsView } from './components/MyBookingsView.tsx';
import { AdminPanelView } from './components/AdminPanelView.tsx';
import { CarDetailModal } from './components/CarDetailModal.tsx';
import { BookingModal } from './components/BookingModal.tsx';
import { Footer } from './components/Footer.tsx';

const COMPARE_STORAGE_KEY = 'meridian_compare_ids_v1';

function loadInitialCompareIds(): string[] {
  try {
    const raw = window.localStorage.getItem(COMPARE_STORAGE_KEY);
    if (!raw) return ['meridian-s7', 'caldera-rx'];
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed
        .filter((id): id is string => typeof id === 'string' && Boolean(getCarById(id)))
        .slice(0, 3);
    }
  } catch {
    // Ignore storage read failures
  }
  return ['meridian-s7', 'caldera-rx'];
}

function DealershipApp() {
  const [activeView, setActiveView] = useState<AppView>('showroom');
  const [availabilityMap, setAvailabilityMap] = useState<Record<string, boolean>>({});
  const [availabilityLoading, setAvailabilityLoading] = useState(true);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);

  const [selectedColors, setSelectedColors] = useState<Record<string, string>>(() => {
    const defaults: Record<string, string> = {};
    for (const car of CAR_CATALOG) {
      defaults[car.id] = car.colors[0].name;
    }
    return defaults;
  });

  const [compareIds, setCompareIds] = useState<string[]>(loadInitialCompareIds);
  const [detailCar, setDetailCar] = useState<CarModel | null>(null);

  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [bookingCarId, setBookingCarId] = useState<string>(CAR_CATALOG[0].id);
  const [bookingColor, setBookingColor] = useState<string>(CAR_CATALOG[0].colors[0].name);
  const [bookingsRefreshSignal, setBookingsRefreshSignal] = useState(0);

  const loadAvailability = useCallback(async () => {
    setAvailabilityLoading(true);
    setAvailabilityError(null);
    try {
      const map = await fetchCarAvailabilityMap();
      setAvailabilityMap(map);
    } catch (error) {
      setAvailabilityError(getReadableErrorMessage(error));
    } finally {
      setAvailabilityLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAvailability();
  }, [loadAvailability]);

  useEffect(() => {
    try {
      window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(compareIds));
    } catch {
      // Ignore storage write failures
    }
  }, [compareIds]);

  function handleSelectColor(carId: string, colorName: string) {
    setSelectedColors((prev) => ({ ...prev, [carId]: colorName }));
  }

  function handleToggleCompare(carId: string) {
    setCompareIds((prev) => {
      if (prev.includes(carId)) {
        return prev.filter((id) => id !== carId);
      }
      if (prev.length >= 3) {
        return prev;
      }
      return [...prev, carId];
    });
  }

  function handleAddCompare(carId: string) {
    setCompareIds((prev) => {
      if (prev.includes(carId) || prev.length >= 3) return prev;
      return [...prev, carId];
    });
  }

  function handleRemoveCompare(carId: string) {
    setCompareIds((prev) => prev.filter((id) => id !== carId));
  }

  function handleClearCompare() {
    setCompareIds([]);
  }

  function handleOpenBookingForCar(car?: CarModel) {
    const target = car ?? CAR_CATALOG.find((c) => {
      const avail = availabilityMap[c.id];
      return avail !== undefined ? avail : c.defaultAvailable;
    }) ?? CAR_CATALOG[0];
    setBookingCarId(target.id);
    setBookingColor(selectedColors[target.id] ?? target.colors[0].name);
    setBookingModalOpen(true);
  }

  function handleAvailabilityChanged(carId: string, available: boolean) {
    setAvailabilityMap((prev) => ({ ...prev, [carId]: available }));
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8F6] text-[#141619]">
      <Navbar
        activeView={activeView}
        compareCount={compareIds.length}
        onNavigate={setActiveView}
        onOpenBooking={() => handleOpenBookingForCar()}
      />

      <main className="flex-1">
        {activeView === 'showroom' && (
          <ShowroomView
            cars={CAR_CATALOG}
            availabilityMap={availabilityMap}
            availabilityLoading={availabilityLoading}
            availabilityError={availabilityError}
            onRetryAvailability={() => void loadAvailability()}
            selectedColors={selectedColors}
            onSelectColor={handleSelectColor}
            compareIds={compareIds}
            onToggleCompare={handleToggleCompare}
            onOpenCompare={() => {
              setActiveView('compare');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBookCar={(car) => handleOpenBookingForCar(car)}
            onViewSpecs={(car) => setDetailCar(car)}
          />
        )}

        {activeView === 'compare' && (
          <CompareView
            cars={CAR_CATALOG}
            compareIds={compareIds}
            availabilityMap={availabilityMap}
            onAddCompare={handleAddCompare}
            onRemoveCompare={handleRemoveCompare}
            onClearCompare={handleClearCompare}
            onBookCar={(car) => handleOpenBookingForCar(car)}
            onBackToShowroom={() => {
              setActiveView('showroom');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeView === 'my-bookings' && (
          <MyBookingsView
            cars={CAR_CATALOG}
            refreshSignal={bookingsRefreshSignal}
            onBrowseShowroom={() => {
              setActiveView('showroom');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBookDrive={() => handleOpenBookingForCar()}
          />
        )}

        {activeView === 'admin' && (
          <AdminPanelView
            cars={CAR_CATALOG}
            availabilityMap={availabilityMap}
            onAvailabilityChanged={handleAvailabilityChanged}
            onGoToMyBookings={() => {
              setActiveView('my-bookings');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onGoToShowroom={() => {
              setActiveView('showroom');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
      </main>

      <Footer
        onNavigate={setActiveView}
        onOpenBooking={() => handleOpenBookingForCar()}
      />

      <CarDetailModal
        car={detailCar}
        available={
          detailCar
            ? availabilityMap[detailCar.id] !== undefined
              ? availabilityMap[detailCar.id]
              : detailCar.defaultAvailable
            : true
        }
        selectedColor={
          detailCar ? selectedColors[detailCar.id] ?? detailCar.colors[0].name : ''
        }
        isCompared={detailCar ? compareIds.includes(detailCar.id) : false}
        onSelectColor={handleSelectColor}
        onToggleCompare={handleToggleCompare}
        onBookCar={(car) => handleOpenBookingForCar(car)}
        onClose={() => setDetailCar(null)}
      />

      <BookingModal
        isOpen={bookingModalOpen}
        cars={CAR_CATALOG}
        availabilityMap={availabilityMap}
        initialCarId={bookingCarId}
        initialColor={bookingColor}
        onClose={() => setBookingModalOpen(false)}
        onBookingCreated={() => setBookingsRefreshSignal((n) => n + 1)}
        onViewMyBookings={() => {
          setActiveView('my-bookings');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <DealershipApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
