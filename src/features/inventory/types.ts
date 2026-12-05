export interface BedItem {
  id: string;
  roomId: string;
  label: string;
  status: "AVAILABLE" | "BLOCKED";
  blockReason: string | null;
  isOccupied: boolean;
  activeStayId: string | null;
  resident: {
    id: string;
    fullName: string;
  } | null;
}

export interface RoomWithBeds {
  id: string;
  propertyId: string;
  name: string;
  floor: string;
  type: string;
  monthlyRent: number; // paise
  beds: BedItem[];
}

export interface RoomsSummary {
  physicalBeds: number;
  sellableBeds: number;
  occupiedBeds: number;
  freeBeds: number;
  blockedBeds: number;
}

export interface RoomsBoardResponse {
  rooms: RoomWithBeds[];
  summary: RoomsSummary;
}

export interface RoomsFilters {
  q?: string;
  status?: "AVAILABLE" | "BLOCKED";
  occupancy?: "OCCUPIED" | "FREE";
}
