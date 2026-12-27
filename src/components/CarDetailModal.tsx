import { useEffect } from 'react';
import { Check, X } from 'lucide-react';
import type { CarModel } from '../types.ts';
import { formatCurrency } from '../data/cars.ts';
import { CarImage } from './CarImage.tsx';

interface CarDetailModalProps {
  car: CarModel | null;
  available: boolean;
  selectedColor: string;
  isCompared: boolean;
  onSelectColor: (carId: string, colorName: string) => void;
  onToggleCompare: (carId: string) => void;
  onBookCar: (car: CarModel) => void;
  onClose: () => void;
}

export function CarDetailModal({
  car,
  available,
  selectedColor,
  isCompared,
  onSelectColor,
  onToggleCompare,
  onBookCar,
  onClose,
}: CarDetailModalProps) {
  useEffect(() => {
    if (!car) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [car, onClose]);

  if (!car) return null;

  const specRows: { label: string; value: string }[] = [
    { label: 'Engine / Motor', value: car.engine },
    { label: 'Transmission', value: car.transmission },
    { label: 'Fuel Type', value: car.fuelType },
    { label: 'Mileage / Range', value: car.mileage },
    { label: 'Horsepower', value: car.horsepower },
    { label: 'Torque', value: car.torque },
    { label: '0–60 mph', value: car.acceleration },
    { label: 'Drivetrain', value: car.drivetrain },
    { label: 'Seating Capacity', value: `${car.seating} passengers` },
    { label: 'Cargo Space', value: car.cargoVolume },
    { label: 'Warranty', value: car.warranty },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="car-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-[#E6E6E2] w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 z-10 bg-white border-b border-[#E6E6E2] px-6 py-4 flex items-center justify-between gap-4">
          <div className="text-xs text-[#5A6068]">
            {car.year} · {car.brand} · {car.bodyStyle}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center text-[#5A6068] hover:text-[#141619] hover:bg-[#F3F2EE] transition-colors cursor-pointer"
            aria-label="Close vehicle details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-6 bg-[#ECEBE6]">
            <div className="aspect-[4/3] lg:h-full">
              <CarImage
                src={car.imageUrl}
                alt={`${car.year} ${car.brand} ${car.model}`}
                brand={car.brand}
                model={car.model}
              />
            </div>
          </div>

          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <h2
                id="car-detail-title"
                className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#141619] mb-1"
              >
                {car.brand} {car.model}
              </h2>
              <div className="flex items-center gap-3 text-sm mb-4">
                <span className="font-mono font-medium text-[#141619] tabular-nums">
                  {formatCurrency(car.price)}
                </span>
                <span aria-hidden="true" className="text-[#C9C9C4]">·</span>
                <span className={available ? 'text-[#1D5B4C] font-medium' : 'text-[#8C5214] font-medium'}>
                  {available ? 'Available for Test Drive' : 'Currently Reserved'}
                </span>
              </div>
              <p className="text-sm text-[#5A6068] leading-relaxed mb-6">
                {car.description}
              </p>

              <div className="mb-6">
                <p className="text-xs text-[#7A8088] mb-2">
                  Available Exterior Colors — <span className="text-[#141619] font-medium">{selectedColor}</span>
                </p>
                <div className="flex items-center gap-2.5">
                  {car.colors.map((color) => {
                    const active = selectedColor === color.name;
                    return (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() => onSelectColor(car.id, color.name)}
                        title={color.name}
                        aria-label={`Choose ${color.name}`}
                        aria-pressed={active}
                        className={`w-7 h-7 rounded-full border transition-all cursor-pointer ${
                          active
                            ? 'border-[#141619] ring-1 ring-[#141619] ring-offset-2'
                            : 'border-[#C9C9C4] hover:border-[#5A6068]'
                        }`}
                        style={{ backgroundColor: color.hex }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                disabled={!available}
                onClick={() => {
                  onClose();
                  onBookCar(car);
                }}
                className={`flex-1 py-3 px-5 text-sm font-medium transition-colors whitespace-nowrap ${
                  available
                    ? 'bg-[#141619] text-white hover:bg-[#B4532A] cursor-pointer'
                    : 'bg-[#ECEBE6] text-[#7A8088] cursor-not-allowed'
                }`}
              >
                {available ? 'Book a Test Drive' : 'Currently Reserved'}
              </button>
              <button
                type="button"
                onClick={() => onToggleCompare(car.id)}
                className={`inline-flex items-center justify-center gap-1.5 py-3 px-4 text-sm font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                  isCompared
                    ? 'border-[#B4532A] text-[#B4532A] bg-[#FBF4F0]'
                    : 'border-[#E6E6E2] text-[#141619] hover:border-[#141619]'
                }`}
              >
                {isCompared && <Check className="w-4 h-4" aria-hidden="true" />}
                <span>{isCompared ? 'In Compare' : 'Compare'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Full Specification Sheet */}
        <div className="border-t border-[#E6E6E2] p-6 sm:p-8 bg-[#F8F8F6]">
          <h3 className="font-display text-lg font-semibold text-[#141619] mb-4">
            Technical Specifications
          </h3>
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-4">
            {specRows.map((row) => (
              <div key={row.label} className="pb-3 border-b border-[#E6E6E2]">
                <dt className="text-xs text-[#7A8088] mb-0.5">{row.label}</dt>
                <dd className="text-sm font-medium text-[#141619] tabular-nums">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
