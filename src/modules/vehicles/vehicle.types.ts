export interface CreateVehicleDTO {
  brand: string;
  model: string;
  year: number;
  registration_number: string;
  vehicle_type?: string;
}
