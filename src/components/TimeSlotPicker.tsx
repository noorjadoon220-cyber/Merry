import { AlertCircle, Check, Clock, Loader2, Lock } from 'lucide-react';
import { TIME_SLOTS, type TimeSlot } from '../types.ts';
import { isTimeSlotPast } from '../lib/validation.ts';

interface TimeSlotPickerProps {
  selectedDate: string;
  selectedTime: TimeSlot | '';
  bookedSlots: TimeSlot[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onSelect: (slot: TimeSlot) => void;
  validationError?: string;
}

export function TimeSlotPicker({
  selectedDate,
  selectedTime,
  bookedSlots,
  loading = false,
  error = null,
  onRetry,
  onSelect,
  validationError,
}: TimeSlotPickerProps) {
  const evaluated = TIME_SLOTS.map((slot) => {
    const isBooked = bookedSlots.includes(slot);
    const isPast = isTimeSlotPast(selectedDate, slot);
    return {
      slot,
      isBooked,
      isPast,
      isUnavailable: isBooked || isPast,
    };
  });

  const unavailableSlots = evaluated.filter((item) => item.isUnavailable);
  const upcomingSlots = evaluated.filter((item) => !item.isUnavailable);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#141619]">
          Preferred Time *
        </span>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5A6068]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-[#141619] inline-block" aria-hidden="true" />
            <span>Passed / Booked</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-white border border-[#C9C9C4] inline-block" aria-hidden="true" />
            <span>Available</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-[#B4532A] inline-block" aria-hidden="true" />
            <span>Selected</span>
          </span>
        </div>
      </div>

      {loading ? (
        <div className="p-4 border border-[#E6E6E2] bg-[#F8F8F6] flex items-center justify-center gap-2 text-xs text-[#5A6068]">
          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          <span>Checking slot availability...</span>
        </div>
      ) : (
        <div className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 p-2.5 bg-[#FDF4F3] border border-[#E2C2BC] text-xs text-[#8E2A2A]"
            >
              <span className="inline-flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Could not check booked slots: {error}</span>
              </span>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
                >
                  Retry
                </button>
              )}
            </div>
          )}

          {/* Passed & Already Booked Slots (Solid Black) */}
          {unavailableSlots.length > 0 && (
            <div>
              <p className="text-[11px] font-medium text-[#141619] mb-2">
                Unavailable — Passed or Already Booked ({unavailableSlots.length})
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {unavailableSlots.map(({ slot, isBooked }) => (
                  <button
                    key={slot}
                    type="button"
                    disabled
                    aria-disabled="true"
                    className="px-3 py-2.5 bg-[#141619] text-white border border-[#141619] text-left cursor-not-allowed opacity-95 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-medium line-through tabular-nums text-white/85">
                        {slot}
                      </div>
                      <div className="text-[11px] font-medium text-white/90 mt-0.5">
                        {isBooked ? 'Already Booked' : 'Time Passed'}
                      </div>
                    </div>
                    {isBooked ? (
                      <Lock className="w-3.5 h-3.5 text-white/75 shrink-0" aria-hidden="true" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 text-white/75 shrink-0" aria-hidden="true" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Upcoming Available Slots (Shown Below) */}
          <div>
            <p className="text-[11px] font-medium text-[#5A6068] mb-2">
              Upcoming Available Times ({upcomingSlots.length})
            </p>
            {upcomingSlots.length === 0 ? (
              <div className="p-4 border border-[#E6E6E2] bg-[#F8F8F6] text-xs text-[#5A6068]">
                All time slots for this date have already passed or are booked. Please choose a future date above.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {upcomingSlots.map(({ slot }) => {
                  const isSelected = selectedTime === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => onSelect(slot)}
                      aria-pressed={isSelected}
                      className={`px-3 py-2.5 border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B4532A] ${
                        isSelected
                          ? 'bg-[#FBF4F0] border-[#B4532A] text-[#B4532A]'
                          : 'bg-white border-[#E6E6E2] text-[#141619] hover:border-[#141619]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-medium tabular-nums">
                          {slot}
                        </div>
                        <div
                          className={`text-[11px] mt-0.5 ${
                            isSelected ? 'text-[#B4532A] font-medium' : 'text-[#1D5B4C]'
                          }`}
                        >
                          {isSelected ? 'Selected' : 'Available'}
                        </div>
                      </div>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {validationError && (
        <p role="alert" className="text-xs text-[#8E2A2A]">
          {validationError}
        </p>
      )}
    </div>
  );
}
