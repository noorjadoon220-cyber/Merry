import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CATALOG_CAR_IDS,
  SAMPLE_BOOKING_SEEDS,
  getCarById,
} from '../data/cars.ts';
import type {
  BookingFormValues,
  BookingStatus,
  TestDriveBooking,
  TimeSlot,
} from '../types.ts';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
} from './firebase.ts';
import {
  buildSlotDocId,
  generateBookingRef,
  getDateDaysFromNow,
} from './validation.ts';

const BOOKINGS_COLLECTION = 'testDriveBookings';
const CARS_COLLECTION = 'cars';
const BOOKED_SLOTS_COLLECTION = 'bookedSlots';

function timestampToMs(value: unknown): number {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    'toMillis' in value &&
    typeof (value as { toMillis?: unknown }).toMillis === 'function'
  ) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function mapDocToBooking(id: string, data: Record<string, unknown>): TestDriveBooking {
  return {
    id,
    bookingRef: String(data.bookingRef ?? ''),
    ownerId: String(data.ownerId ?? ''),
    carId: String(data.carId ?? ''),
    carBrand: String(data.carBrand ?? ''),
    carModel: String(data.carModel ?? ''),
    carPrice: typeof data.carPrice === 'number' ? data.carPrice : 0,
    selectedColor: String(data.selectedColor ?? ''),
    customerName: String(data.customerName ?? ''),
    contactPhone: String(data.contactPhone ?? ''),
    customerEmail: String(data.customerEmail ?? ''),
    preferredDate: String(data.preferredDate ?? ''),
    preferredTime: String(data.preferredTime ?? '10:30 AM') as TimeSlot,
    notes: String(data.notes ?? ''),
    status: String(data.status ?? 'pending') as BookingStatus,
    isSampleData: Boolean(data.isSampleData),
    createdAtMs: timestampToMs(data.createdAt),
    updatedAtMs: timestampToMs(data.updatedAt),
  };
}

export async function fetchCarAvailabilityMap(): Promise<Record<string, boolean>> {
  const path = CARS_COLLECTION;
  try {
    const q = query(
      collection(db, path),
      where('carId', 'in', [...CATALOG_CAR_IDS]),
      limit(20),
    );
    const snapshot = await getDocs(q);
    const map: Record<string, boolean> = {};
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (typeof data.carId === 'string' && typeof data.available === 'boolean') {
        map[data.carId] = data.available;
      }
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function setCarAvailability(carId: string, available: boolean): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Please sign in as an administrator to update availability.');
  }
  const car = getCarById(carId);
  if (!car) {
    throw new Error('Selected vehicle was not found in the catalog.');
  }
  const path = `${CARS_COLLECTION}/${carId}`;
  try {
    const docRef = doc(db, CARS_COLLECTION, carId);
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        available,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        carId: car.id,
        brand: car.brand,
        model: car.model,
        available,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchBookedSlotsForCarDate(
  carId: string,
  preferredDate: string,
): Promise<TimeSlot[]> {
  const path = BOOKED_SLOTS_COLLECTION;
  try {
    const q = query(
      collection(db, path),
      where('carId', '==', carId),
      limit(100),
    );
    const snapshot = await getDocs(q);
    const slots: TimeSlot[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (
        data.preferredDate === preferredDate &&
        typeof data.preferredTime === 'string'
      ) {
        slots.push(data.preferredTime as TimeSlot);
      }
    });
    return slots;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createTestDriveBooking(
  values: BookingFormValues,
): Promise<TestDriveBooking> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Please sign in with Google before submitting your booking.');
  }
  const car = getCarById(values.carId);
  if (!car) {
    throw new Error('Please choose a valid showroom vehicle.');
  }

  const bookingRef = generateBookingRef();
  const bookingId = `bk-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const slotId = buildSlotDocId(car.id, values.preferredDate, values.preferredTime);
  const path = `${BOOKINGS_COLLECTION}/${bookingId}`;

  const payload = {
    bookingRef,
    ownerId: uid,
    carId: car.id,
    carBrand: car.brand,
    carModel: car.model,
    carPrice: car.price,
    selectedColor: values.selectedColor.trim(),
    customerName: values.customerName.trim(),
    contactPhone: values.contactPhone.trim(),
    customerEmail: values.customerEmail.trim(),
    preferredDate: values.preferredDate,
    preferredTime: values.preferredTime,
    notes: values.notes.trim(),
    status: 'pending' as BookingStatus,
    isSampleData: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const slotDocRef = doc(db, BOOKED_SLOTS_COLLECTION, slotId);
    const existingSlot = await getDoc(slotDocRef);
    if (existingSlot.exists()) {
      throw new Error(
        `The ${values.preferredTime} slot on ${values.preferredDate} is already booked. Please choose another available time.`,
      );
    }

    const batch = writeBatch(db);
    batch.set(doc(db, BOOKINGS_COLLECTION, bookingId), payload);
    batch.set(slotDocRef, {
      carId: car.id,
      preferredDate: values.preferredDate,
      preferredTime: values.preferredTime,
      ownerId: uid,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    const now = Date.now();
    return {
      id: bookingId,
      bookingRef: payload.bookingRef,
      ownerId: payload.ownerId,
      carId: payload.carId,
      carBrand: payload.carBrand,
      carModel: payload.carModel,
      carPrice: payload.carPrice,
      selectedColor: payload.selectedColor,
      customerName: payload.customerName,
      contactPhone: payload.contactPhone,
      customerEmail: payload.customerEmail,
      preferredDate: payload.preferredDate,
      preferredTime: payload.preferredTime,
      notes: payload.notes,
      status: payload.status,
      isSampleData: payload.isSampleData,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('already booked')
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserBookings(uid: string): Promise<TestDriveBooking[]> {
  const path = BOOKINGS_COLLECTION;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50),
    );
    const snapshot = await getDocs(q);
    const items: TestDriveBooking[] = [];
    snapshot.forEach((docSnap) => {
      items.push(mapDocToBooking(docSnap.id, docSnap.data() as Record<string, unknown>));
    });
    return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllBookingsAdmin(): Promise<TestDriveBooking[]> {
  const path = BOOKINGS_COLLECTION;
  try {
    const q = query(collection(db, path), limit(100));
    const snapshot = await getDocs(q);
    const items: TestDriveBooking[] = [];
    snapshot.forEach((docSnap) => {
      items.push(mapDocToBooking(docSnap.id, docSnap.data() as Record<string, unknown>));
    });
    return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function rescheduleBooking(
  booking: TestDriveBooking,
  preferredDate: string,
  preferredTime: TimeSlot,
  notes: string,
): Promise<void> {
  const uid = auth.currentUser?.uid;
  const path = `${BOOKINGS_COLLECTION}/${booking.id}`;
  const oldSlotId = buildSlotDocId(booking.carId, booking.preferredDate, booking.preferredTime);
  const newSlotId = buildSlotDocId(booking.carId, preferredDate, preferredTime);
  try {
    if (uid && oldSlotId !== newSlotId) {
      const newSlotRef = doc(db, BOOKED_SLOTS_COLLECTION, newSlotId);
      const existingNew = await getDoc(newSlotRef);
      if (existingNew.exists()) {
        throw new Error(
          `The ${preferredTime} slot on ${preferredDate} is already booked. Please choose another available time.`,
        );
      }
      const batch = writeBatch(db);
      batch.update(doc(db, BOOKINGS_COLLECTION, booking.id), {
        preferredDate,
        preferredTime,
        notes: notes.trim(),
        updatedAt: serverTimestamp(),
      });
      batch.delete(doc(db, BOOKED_SLOTS_COLLECTION, oldSlotId));
      batch.set(newSlotRef, {
        carId: booking.carId,
        preferredDate,
        preferredTime,
        ownerId: uid,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return;
    }

    await updateDoc(doc(db, BOOKINGS_COLLECTION, booking.id), {
      preferredDate,
      preferredTime,
      notes: notes.trim(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('already booked')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelBooking(booking: TestDriveBooking): Promise<void> {
  const path = `${BOOKINGS_COLLECTION}/${booking.id}`;
  const slotId = buildSlotDocId(booking.carId, booking.preferredDate, booking.preferredTime);
  try {
    await updateDoc(doc(db, BOOKINGS_COLLECTION, booking.id), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
    // Release slot lock best-effort if present
    try {
      const slotRef = doc(db, BOOKED_SLOTS_COLLECTION, slotId);
      const slotSnap = await getDoc(slotRef);
      if (slotSnap.exists()) {
        await deleteDoc(slotRef);
      }
    } catch {
      // Slot might already be released or created prior to slot tracking
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateBookingStatus(
  booking: TestDriveBooking,
  status: BookingStatus,
): Promise<void> {
  const path = `${BOOKINGS_COLLECTION}/${booking.id}`;
  const slotId = buildSlotDocId(booking.carId, booking.preferredDate, booking.preferredTime);
  try {
    await updateDoc(doc(db, BOOKINGS_COLLECTION, booking.id), {
      status,
      updatedAt: serverTimestamp(),
    });
    if (status === 'cancelled') {
      try {
        const slotRef = doc(db, BOOKED_SLOTS_COLLECTION, slotId);
        const slotSnap = await getDoc(slotRef);
        if (slotSnap.exists()) {
          await deleteDoc(slotRef);
        }
      } catch {
        // Best-effort cleanup
      }
    } else if (status === 'pending' || status === 'confirmed') {
      try {
        const slotRef = doc(db, BOOKED_SLOTS_COLLECTION, slotId);
        const slotSnap = await getDoc(slotRef);
        if (!slotSnap.exists() && auth.currentUser?.uid) {
          await setDoc(slotRef, {
            carId: booking.carId,
            preferredDate: booking.preferredDate,
            preferredTime: booking.preferredTime,
            ownerId: auth.currentUser.uid,
            updatedAt: serverTimestamp(),
          });
        }
      } catch {
        // Best-effort lock restoration
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteBooking(booking: TestDriveBooking): Promise<void> {
  const path = `${BOOKINGS_COLLECTION}/${booking.id}`;
  const slotId = buildSlotDocId(booking.carId, booking.preferredDate, booking.preferredTime);
  try {
    await deleteDoc(doc(db, BOOKINGS_COLLECTION, booking.id));
    try {
      const slotRef = doc(db, BOOKED_SLOTS_COLLECTION, slotId);
      const slotSnap = await getDoc(slotRef);
      if (slotSnap.exists()) {
        await deleteDoc(slotRef);
      }
    } catch {
      // Best-effort cleanup
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleBookingsAdmin(): Promise<number> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Please sign in as an administrator to load sample bookings.');
  }
  let createdCount = 0;
  for (const seed of SAMPLE_BOOKING_SEEDS) {
    const car = getCarById(seed.carId);
    if (!car) continue;
    const path = `${BOOKINGS_COLLECTION}/${seed.id}`;
    const preferredDate = getDateDaysFromNow(seed.daysFromNow);
    const slotId = buildSlotDocId(car.id, preferredDate, seed.preferredTime);
    try {
      const ref = doc(db, BOOKINGS_COLLECTION, seed.id);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        continue;
      }
      const batch = writeBatch(db);
      batch.set(ref, {
        bookingRef: seed.bookingRef,
        ownerId: uid,
        carId: car.id,
        carBrand: car.brand,
        carModel: car.model,
        carPrice: car.price,
        selectedColor: seed.selectedColor,
        customerName: seed.customerName,
        contactPhone: seed.contactPhone,
        customerEmail: seed.customerEmail,
        preferredDate,
        preferredTime: seed.preferredTime,
        notes: seed.notes,
        status: seed.status,
        isSampleData: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const slotRef = doc(db, BOOKED_SLOTS_COLLECTION, slotId);
      const slotSnap = await getDoc(slotRef);
      if (!slotSnap.exists() && seed.status !== 'cancelled') {
        batch.set(slotRef, {
          carId: car.id,
          preferredDate,
          preferredTime: seed.preferredTime,
          ownerId: uid,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      createdCount += 1;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
  return createdCount;
}

export async function checkUserIsAdmin(uid: string, email: string | null, emailVerified: boolean): Promise<boolean> {
  if (emailVerified && email === 'noorjadoon220@gmail.com') {
    return true;
  }
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    // Non-admin read denial should cleanly resolve to false
    void path;
    return false;
  }
}
