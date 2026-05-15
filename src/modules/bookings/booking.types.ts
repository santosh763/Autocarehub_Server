export type BookingStatus =
  | "pending"
  | "confirmed"
  | "completed"
  | "cancelled";

export interface CreateBookingDTO {
  vehicleId: number;
  serviceType: string;
  serviceDate: string; // YYYY-MM-DD
  serviceTime: string;
}
