import { useState } from 'react';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import type { CarModel } from '../types.ts';
import { formatCurrency } from '../data/cars.ts';
import { CarImage } from './CarImage.tsx';

interface CompareViewProps {
  cars: CarModel[];
  compareIds: string[];
  availabilityMap: Record<string, boolean>;
  onAddCompare: (carId: string) => void;
  onRemoveCompare: (carId: string) => void;
  onClearCompare: () => void;
  onBookCar: (car: CarModel) => void;
  onBackToShowroom: () => void;
}

interface CompareRow {
  label: string;
  getValue: (car: CarModel) => string;
  numeric?: boolean;
}

const COMPARE_ROWS: CompareRow[] = [
  { label: 'Body Style', getValue: (c) => c.bodyStyle },
  { label: 'Model Year', getValue: (c) => String(c.year), numeric: true },
  { label: 'Engine / Motor', getValue: (c) => c.engine },
  { label: 'Transmission', getValue: (c) => c.transmission },
  { label: 'Fuel Type', getValue: (c) => c.fuelType },
  { label: 'Mileage / Range', getValue: (c) => c.mileage, numeric: true },
  { label: 'Horsepower', getValue: (c) => c.horsepower, numeric: true },
  { label: 'Torque', getValue: (c) => c.torque, numeric: true },
  { label: '0–60 mph', getValue: (c) => c.acceleration, numeric: true },
  { label: 'Drivetrain', getValue: (c) => c.drivetrain },
  { label: 'Seating', getValue: (c) => `${c.seating} passengers`, numeric: true },
  { label: 'Cargo Space', getValue: (c) => c.cargoVolume },
  { label: 'Available Colors', getValue: (c) => c.colors.map((col) => col.name).join(', ') },
];

export function CompareView({
  cars,
  compareIds,
  availabilityMap,
  onAddCompare,
  onRemoveCompare,
  onClearCompare,
  onBookCar,
  onBackToShowroom,
}: CompareViewProps) {
  const [differencesOnly, setDifferencesOnly] = useState(false);

  const selectedCars = compareIds
    .map((id) => cars.find((c) => c.id === id))
    .filter((c): c is CarModel => Boolean(c));

  const availableToAdd = cars.filter((c) => !compareIds.includes(c.id));
  const lowestPrice =
    selectedCars.length > 1
      ? Math.min(...selectedCars.map((c) => c.price))
      : null;

  const visibleRows = differencesOnly && selectedCars.length > 1
    ? COMPARE_ROWS.filter((row) => {
        const values = selectedCars.map((car) => row.getValue(car));
        return new Set(values).size > 1;
      })
    : COMPARE_ROWS;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E6E6E2] mb-8">
        <div>
          <button
            type="button"
            onClick={onBackToShowroom}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A6068] hover:text-[#141619] mb-3 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Showroom</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#141619]">
            Compare Models & Prices
          </h1>
          <p className="text-sm text-[#5A6068] mt-1">
            Compare up to three showroom vehicles side by side across price, powertrain, efficiency, and features.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {selectedCars.length > 1 && (
            <label className="inline-flex items-center gap-2 text-sm text-[#141619] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={differencesOnly}
                onChange={(e) => setDifferencesOnly(e.target.checked)}
                className="w-4 h-4 accent-[#B4532A] cursor-pointer"
              />
              <span>Highlight differences only</span>
            </label>
          )}
          {selectedCars.length > 0 && (
            <button
              type="button"
              onClick={onClearCompare}
              className="text-xs font-medium text-[#5A6068] hover:text-[#8E2A2A] underline underline-offset-4 cursor-pointer"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {selectedCars.length === 0 ? (
        <div className="bg-white border border-[#E6E6E2] p-8 sm:p-12 text-center">
          <h2 className="font-display text-xl font-semibold text-[#141619] mb-2">
            No vehicles selected for comparison
          </h2>
          <p className="text-sm text-[#5A6068] max-w-md mx-auto mb-8">
            Choose up to three models below to compare prices, engines, fuel types, mileage, and color options side by side.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-3xl mx-auto text-left">
            {cars.map((car) => (
              <button
                key={car.id}
                type="button"
                onClick={() => onAddCompare(car.id)}
                className="flex items-center justify-between gap-3 p-4 border border-[#E6E6E2] bg-[#F8F8F6] hover:border-[#141619] hover:bg-white transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="font-display text-sm font-semibold text-[#141619] truncate">
                    {car.brand} {car.model}
                  </p>
                  <p className="text-xs text-[#5A6068] font-mono tabular-nums">
                    {formatCurrency(car.price)}
                  </p>
                </div>
                <Plus className="w-4 h-4 text-[#141619] shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E6E6E2] overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse">
            <thead>
              <tr className="border-b border-[#E6E6E2]">
                <th className="w-[200px] p-5 text-left align-bottom bg-[#F8F8F6] text-xs font-medium text-[#5A6068]">
                  Specification
                </th>
                {selectedCars.map((car) => {
                  const isAvailable =
                    availabilityMap[car.id] !== undefined
                      ? availabilityMap[car.id]
                      : car.defaultAvailable;
                  const isLowest = lowestPrice !== null && car.price === lowestPrice;
                  return (
                    <th
                      key={car.id}
                      className="p-5 text-left align-top border-l border-[#EFEFEA] font-normal"
                      style={{ width: `${Math.floor(80 / Math.max(selectedCars.length + (selectedCars.length < 3 ? 1 : 0), 1))}%` }}
                    >
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div>
                          <p className="text-xs text-[#5A6068]">{car.brand}</p>
                          <p className="font-display text-lg font-semibold text-[#141619]">
                            {car.model}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveCompare(car.id)}
                          aria-label={`Remove ${car.brand} ${car.model} from comparison`}
                          className="p-1.5 text-[#7A8088] hover:text-[#8E2A2A] hover:bg-[#F3F2EE] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="aspect-[4/3] bg-[#ECEBE6] mb-3 overflow-hidden">
                        <CarImage
                          src={car.imageUrl}
                          alt={`${car.brand} ${car.model}`}
                          brand={car.brand}
                          model={car.model}
                        />
                      </div>
                      <div className="flex items-baseline gap-2 mb-3">
                        <span className="font-mono text-lg font-semibold text-[#141619] tabular-nums">
                          {formatCurrency(car.price)}
                        </span>
                        {isLowest && (
                          <span className="text-xs font-medium text-[#1D5B4C]">
                            Lowest Price
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => onBookCar(car)}
                        className={`w-full py-2 px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                          isAvailable
                            ? 'bg-[#141619] text-white hover:bg-[#B4532A] cursor-pointer'
                            : 'bg-[#ECEBE6] text-[#7A8088] cursor-not-allowed'
                        }`}
                      >
                        {isAvailable ? 'Book a Test Drive' : 'Currently Reserved'}
                      </button>
                    </th>
                  );
                })}
                {selectedCars.length < 3 && (
                  <th className="p-5 text-left align-top border-l border-[#EFEFEA] bg-[#FBFBF9] font-normal">
                    <p className="text-xs font-medium text-[#5A6068] mb-3">Add a vehicle</p>
                    <select
                      aria-label="Add a vehicle to compare"
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) {
                          onAddCompare(e.target.value);
                          e.target.value = '';
                        }
                      }}
                      className="w-full h-10 px-3 bg-white border border-[#E6E6E2] text-sm text-[#141619] focus:outline-none focus:border-[#141619] cursor-pointer"
                    >
                      <option value="">Select model...</option>
                      {availableToAdd.map((car) => (
                        <option key={car.id} value={car.id}>
                          {car.brand} {car.model} ({formatCurrency(car.price)})
                        </option>
                      ))}
                    </select>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => (
                <tr key={row.label} className="border-b border-[#EFEFEA] last:border-b-0">
                  <td className="px-5 py-4 text-xs font-medium text-[#5A6068] bg-[#F8F8F6] align-top">
                    {row.label}
                  </td>
                  {selectedCars.map((car) => (
                    <td
                      key={car.id}
                      className={`px-5 py-4 text-sm text-[#141619] border-l border-[#EFEFEA] align-top ${
                        row.numeric ? 'tabular-nums' : ''
                      }`}
                    >
                      {row.getValue(car)}
                    </td>
                  ))}
                  {selectedCars.length < 3 && (
                    <td className="px-5 py-4 border-l border-[#EFEFEA] bg-[#FBFBF9]" />
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
