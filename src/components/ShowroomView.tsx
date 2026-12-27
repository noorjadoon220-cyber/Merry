import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpDown,
  Check,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { BodyStyle, CarModel, FuelType } from '../types.ts';
import { formatCurrency } from '../data/cars.ts';
import { CarImage } from './CarImage.tsx';

interface ShowroomViewProps {
  cars: CarModel[];
  availabilityMap: Record<string, boolean>;
  availabilityLoading: boolean;
  availabilityError: string | null;
  onRetryAvailability: () => void;
  selectedColors: Record<string, string>;
  onSelectColor: (carId: string, colorName: string) => void;
  compareIds: string[];
  onToggleCompare: (carId: string) => void;
  onOpenCompare: () => void;
  onBookCar: (car: CarModel) => void;
  onViewSpecs: (car: CarModel) => void;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'efficiency';

const BODY_FILTERS: readonly ('All' | BodyStyle)[] = [
  'All',
  'Sedan',
  'SUV',
  'Coupe',
  'Hatchback',
  'Wagon',
  'Pickup',
];

const FUEL_FILTERS: readonly ('All' | FuelType)[] = [
  'All',
  'Electric',
  'Plug-in Hybrid',
  'Hybrid',
  'Gasoline',
];

export function ShowroomView({
  cars,
  availabilityMap,
  availabilityLoading,
  availabilityError,
  onRetryAvailability,
  selectedColors,
  onSelectColor,
  compareIds,
  onToggleCompare,
  onOpenCompare,
  onBookCar,
  onViewSpecs,
}: ShowroomViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [bodyFilter, setBodyFilter] = useState<'All' | BodyStyle>('All');
  const [fuelFilter, setFuelFilter] = useState<'All' | FuelType>('All');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [compareLimitNotice, setCompareLimitNotice] = useState(false);

  const heroCar = cars[0];

  const filteredCars = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = cars.filter((car) => {
      if (bodyFilter !== 'All' && car.bodyStyle !== bodyFilter) return false;
      if (fuelFilter !== 'All' && car.fuelType !== fuelFilter) return false;
      if (query) {
        const haystack = `${car.brand} ${car.model} ${car.bodyStyle} ${car.fuelType} ${car.engine}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'efficiency') {
      return [...list].sort((a, b) => b.efficiencyScore - a.efficiencyScore);
    }
    return list;
  }, [cars, searchQuery, bodyFilter, fuelFilter, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    bodyFilter !== 'All' ||
    fuelFilter !== 'All' ||
    sortBy !== 'featured';

  function handleResetFilters() {
    setSearchQuery('');
    setBodyFilter('All');
    setFuelFilter('All');
    setSortBy('featured');
  }

  function handleCompareClick(carId: string) {
    const isAlreadySelected = compareIds.includes(carId);
    if (!isAlreadySelected && compareIds.length >= 3) {
      setCompareLimitNotice(true);
      window.setTimeout(() => setCompareLimitNotice(false), 3000);
      return;
    }
    setCompareLimitNotice(false);
    onToggleCompare(carId);
  }

  function scrollToCollection() {
    const el = document.getElementById('collection');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  return (
    <div>
      {/* Architectural 2-Column Split Hero */}
      <section className="border-b border-[#E6E6E2] bg-white">
        <div className="max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 px-4 sm:px-6 lg:px-10 py-12 lg:py-16 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#5A6068] mb-4">
                2026 Collection · Flagship Showroom
              </p>
              <h1
                className="font-display font-semibold tracking-tight text-[#141619] leading-[1.08] mb-5"
                style={{
                  fontSize: 'clamp(2.25rem, 4vw, 3.5rem)',
                  textWrap: 'balance',
                }}
              >
                Engineered for the road ahead
              </h1>
              <p className="text-[15px] sm:text-base text-[#5A6068] leading-relaxed max-w-md mb-8">
                Explore six electric, hybrid, and grand touring models side by side, review complete specifications, and reserve a private dealership test drive.
              </p>
              <div className="flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={scrollToCollection}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium bg-[#141619] text-white hover:bg-[#2A2E33] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B4532A] focus-visible:ring-offset-2"
                >
                  <span>Explore Models</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onOpenCompare}
                  className="inline-flex items-center gap-1.5 py-2 text-sm font-medium text-[#141619] border-b border-[#141619]/30 hover:border-[#B4532A] hover:text-[#B4532A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Compare Models</span>
                </button>
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-[#EFEFEA] flex items-center justify-between gap-4 text-xs text-[#5A6068]">
              <span>Featured: {heroCar.brand} {heroCar.model}</span>
              <span className="font-mono tabular-nums text-[#141619] font-medium">
                {formatCurrency(heroCar.price)}
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 relative min-h-[280px] sm:min-h-[380px] lg:min-h-0 bg-[#ECEBE6] overflow-hidden">
            <CarImage
              src={heroCar.imageUrl}
              alt={`${heroCar.year} ${heroCar.brand} ${heroCar.model} in the showroom`}
              brand={heroCar.brand}
              model={heroCar.model}
              className="lg:h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column Showroom Overview Strip */}
      <section className="border-b border-[#E6E6E2] bg-[#F8F8F6]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E6E6E2]">
          <div className="py-5 pr-4 lg:px-6 lg:first:pl-0">
            <p className="text-xs text-[#5A6068] mb-1">Showroom Fleet</p>
            <p className="font-display text-lg font-semibold text-[#141619] tabular-nums">
              {cars.length} Models
            </p>
          </div>
          <div className="py-5 pl-4 lg:px-6">
            <p className="text-xs text-[#5A6068] mb-1">Powertrains</p>
            <p className="font-display text-lg font-semibold text-[#141619]">
              EV · Hybrid · Gas
            </p>
          </div>
          <div className="py-5 pr-4 lg:px-6">
            <p className="text-xs text-[#5A6068] mb-1">Appointments</p>
            <p className="font-display text-lg font-semibold text-[#141619]">
              6 Daily Time Slots
            </p>
          </div>
          <div className="py-5 pl-4 lg:px-6 lg:last:pr-0">
            <p className="text-xs text-[#5A6068] mb-1">Side-by-Side Tool</p>
            <p className="font-display text-lg font-semibold text-[#141619] tabular-nums">
              Compare up to 3
            </p>
          </div>
        </div>
      </section>

      {/* Collection & Filters */}
      <section id="collection" className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#141619]">
              Available Models
            </h2>
            <p className="text-sm text-[#5A6068] mt-1">
              Select an exterior finish, inspect specifications, compare prices, or reserve a test drive.
            </p>
          </div>
          <p className="text-xs text-[#5A6068] tabular-nums whitespace-nowrap">
            Showing {filteredCars.length} of {cars.length} vehicles
          </p>
        </div>

        {/* Availability sync error banner */}
        {availabilityError && (
          <div
            role="alert"
            className="mb-6 bg-white border border-[#E2C2BC] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-[#8E2A2A]"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Could not refresh live availability: {availabilityError}</span>
            </div>
            <button
              type="button"
              onClick={onRetryAvailability}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141619] underline underline-offset-4 hover:text-[#B4532A] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Compare limit notice */}
        {compareLimitNotice && (
          <div
            role="status"
            className="mb-6 bg-white border border-[#D4A68E] px-4 py-3 flex items-center justify-between gap-3 text-sm text-[#141619]"
          >
            <span>You can compare up to 3 vehicles at a time. Remove one to add another.</span>
            <button
              type="button"
              onClick={onOpenCompare}
              className="text-xs font-semibold text-[#B4532A] hover:underline whitespace-nowrap cursor-pointer"
            >
              Open Compare
            </button>
          </div>
        )}

        {/* Search, Segmented Body Filters, Fuel & Sort */}
        <div className="space-y-4 mb-10 pb-6 border-b border-[#E6E6E2]">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-[#5A6068] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by brand, model, or powertrain"
                aria-label="Search vehicles"
                className="w-full h-11 pl-10 pr-9 bg-white border border-[#E6E6E2] text-sm text-[#141619] placeholder:text-[#7A8088] focus:outline-none focus:border-[#141619] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5A6068] hover:text-[#141619] cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 lg:ml-auto">
              <label className="inline-flex items-center gap-2 h-11 px-3 bg-white border border-[#E6E6E2] text-sm text-[#5A6068]">
                <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="sr-only">Filter by fuel type</span>
                <select
                  value={fuelFilter}
                  onChange={(e) => setFuelFilter(e.target.value as 'All' | FuelType)}
                  className="bg-transparent text-sm font-medium text-[#141619] focus:outline-none cursor-pointer pr-1"
                >
                  {FUEL_FILTERS.map((fuel) => (
                    <option key={fuel} value={fuel}>
                      {fuel === 'All' ? 'All Fuel Types' : fuel}
                    </option>
                  ))}
                </select>
              </label>

              <label className="inline-flex items-center gap-2 h-11 px-3 bg-white border border-[#E6E6E2] text-sm text-[#5A6068]">
                <ArrowUpDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="sr-only">Sort vehicles</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="bg-transparent text-sm font-medium text-[#141619] focus:outline-none cursor-pointer pr-1"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="efficiency">Highest Efficiency</option>
                </select>
              </label>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="h-11 px-3 text-xs font-medium text-[#5A6068] hover:text-[#141619] underline underline-offset-4 whitespace-nowrap cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Filter by body style"
            className="flex items-center gap-1 overflow-x-auto pb-1 -mx-1 px-1"
          >
            {BODY_FILTERS.map((body) => {
              const isActive = bodyFilter === body;
              return (
                <button
                  key={body}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setBodyFilter(body)}
                  className={`px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#141619] text-white'
                      : 'bg-transparent text-[#5A6068] hover:bg-[#ECEBE6] hover:text-[#141619]'
                  }`}
                >
                  {body}
                </button>
              );
            })}
          </div>
        </div>

        {/* Loading skeleton state */}
        {availabilityLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8" aria-busy="true" aria-label="Loading showroom inventory">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="bg-white border border-[#E6E6E2] animate-pulse">
                <div className="aspect-[4/3] bg-[#ECEBE6]" />
                <div className="p-6 space-y-4">
                  <div className="h-3 w-28 bg-[#ECEBE6]" />
                  <div className="h-6 w-48 bg-[#ECEBE6]" />
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="h-8 bg-[#F3F2EE]" />
                    <div className="h-8 bg-[#F3F2EE]" />
                  </div>
                  <div className="h-10 bg-[#ECEBE6]" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredCars.length === 0 ? (
          /* Empty state */
          <div className="bg-white border border-[#E6E6E2] px-6 py-16 text-center">
            <h3 className="font-display text-lg font-semibold text-[#141619] mb-2">
              No models match your filters
            </h3>
            <p className="text-sm text-[#5A6068] max-w-sm mx-auto mb-6">
              Try adjusting your search term, body style, or fuel type to view available showroom vehicles.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-5 py-2.5 text-sm font-medium bg-[#141619] text-white hover:bg-[#2A2E33] transition-colors cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          /* 3-Column Vehicle Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredCars.map((car) => {
              const isAvailable =
                availabilityMap[car.id] !== undefined
                  ? availabilityMap[car.id]
                  : car.defaultAvailable;
              const selectedColor = selectedColors[car.id] ?? car.colors[0].name;
              const isCompared = compareIds.includes(car.id);

              return (
                <article
                  key={car.id}
                  className="bg-white border border-[#E6E6E2] flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <button
                    type="button"
                    onClick={() => onViewSpecs(car)}
                    className="block w-full aspect-[4/3] bg-[#ECEBE6] overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B4532A]"
                    aria-label={`View specifications for ${car.brand} ${car.model}`}
                  >
                    <CarImage
                      src={car.imageUrl}
                      alt={`${car.year} ${car.brand} ${car.model}`}
                      brand={car.brand}
                      model={car.model}
                      className="transition-transform duration-300 hover:scale-[1.03]"
                    />
                  </button>

                  <div className="p-6 flex flex-col flex-1">
                    {/* Quiet unboxed metadata line */}
                    <div className="flex items-center justify-between gap-2 text-xs text-[#5A6068] mb-2">
                      <span>
                        {car.fuelType} · {car.bodyStyle} · {car.year}
                      </span>
                      <span
                        className={`font-medium ${
                          isAvailable ? 'text-[#1D5B4C]' : 'text-[#8C5214]'
                        }`}
                      >
                        {isAvailable ? 'Available' : 'Reserved'}
                      </span>
                    </div>

                    {/* Title + Price baseline */}
                    <div className="flex items-baseline justify-between gap-3 mb-4">
                      <h3 className="font-display text-lg font-semibold tracking-tight text-[#141619]">
                        <button
                          type="button"
                          onClick={() => onViewSpecs(car)}
                          className="text-left hover:text-[#B4532A] transition-colors cursor-pointer"
                        >
                          {car.brand} {car.model}
                        </button>
                      </h3>
                      <span className="font-mono text-[15px] font-medium text-[#141619] tabular-nums whitespace-nowrap">
                        {formatCurrency(car.price)}
                      </span>
                    </div>

                    {/* Key Specs: Engine, Transmission, Fuel Type, Mileage */}
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 py-4 border-y border-[#EFEFEA] text-xs mb-4">
                      <div>
                        <dt className="text-[#7A8088] mb-0.5">Engine</dt>
                        <dd className="text-[#141619] font-medium leading-snug">{car.engine}</dd>
                      </div>
                      <div>
                        <dt className="text-[#7A8088] mb-0.5">Transmission</dt>
                        <dd className="text-[#141619] font-medium leading-snug">{car.transmission}</dd>
                      </div>
                      <div>
                        <dt className="text-[#7A8088] mb-0.5">Fuel Type</dt>
                        <dd className="text-[#141619] font-medium leading-snug">{car.fuelType}</dd>
                      </div>
                      <div>
                        <dt className="text-[#7A8088] mb-0.5">Mileage / Range</dt>
                        <dd className="text-[#141619] font-medium leading-snug tabular-nums">
                          {car.mileage}
                        </dd>
                      </div>
                    </dl>

                    {/* Exterior Color Swatches */}
                    <div className="mb-5">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="text-[#7A8088]">Color</span>
                        <span className="text-[#141619] font-medium">{selectedColor}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {car.colors.map((color) => {
                          const isColorActive = selectedColor === color.name;
                          return (
                            <button
                              key={color.name}
                              type="button"
                              onClick={() => onSelectColor(car.id, color.name)}
                              title={color.name}
                              aria-label={`Select ${color.name} color for ${car.brand} ${car.model}`}
                              aria-pressed={isColorActive}
                              className={`w-6 h-6 rounded-full border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B4532A] focus-visible:ring-offset-2 ${
                                isColorActive
                                  ? 'border-[#141619] ring-1 ring-[#141619] ring-offset-2 ring-offset-white'
                                  : 'border-[#C9C9C4] hover:border-[#5A6068]'
                              }`}
                              style={{ backgroundColor: color.hex }}
                            />
                          );
                        })}
                      </div>
                    </div>

                    {/* Action Row */}
                    <div className="mt-auto flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => onBookCar(car)}
                        disabled={!isAvailable}
                        className={`w-full py-2.5 px-4 text-sm font-medium transition-colors whitespace-nowrap ${
                          isAvailable
                            ? 'bg-[#141619] text-white hover:bg-[#B4532A] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B4532A] focus-visible:ring-offset-2'
                            : 'bg-[#ECEBE6] text-[#7A8088] cursor-not-allowed'
                        }`}
                      >
                        {isAvailable ? 'Book a Test Drive' : 'Currently Reserved'}
                      </button>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleCompareClick(car.id)}
                          aria-pressed={isCompared}
                          className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                            isCompared
                              ? 'border-[#B4532A] text-[#B4532A] bg-[#FBF4F0]'
                              : 'border-[#E6E6E2] text-[#141619] hover:border-[#141619]'
                          }`}
                        >
                          {isCompared && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                          <span>{isCompared ? 'In Compare' : 'Compare'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onViewSpecs(car)}
                          className="py-2 px-3 text-xs font-medium border border-[#E6E6E2] text-[#141619] hover:border-[#141619] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          View Specs
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
