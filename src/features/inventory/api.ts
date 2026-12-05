import { apiFetch } from "@/lib/api-client";
import type {
  BlockBedInput,
  CreateBedInput,
  CreateRoomInput,
  UpdateRoomInput,
} from "@/schemas/inventory";
import type { RoomsBoardResponse, RoomsFilters } from "./types";

export async function fetchRoomsBoard(filters: RoomsFilters): Promise<RoomsBoardResponse> {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.status) params.set("status", filters.status);
  if (filters.occupancy) params.set("occupancy", filters.occupancy);
  const qs = params.toString();
  return apiFetch<RoomsBoardResponse>(`/api/v1/rooms${qs ? `?${qs}` : ""}`);
}

export async function createRoomApi(input: CreateRoomInput) {
  return apiFetch("/api/v1/rooms", { method: "POST", body: input });
}

export async function updateRoomApi(roomId: string, input: UpdateRoomInput) {
  return apiFetch(`/api/v1/rooms/${roomId}`, { method: "PATCH", body: input });
}

export async function createBedApi(roomId: string, input: CreateBedInput) {
  return apiFetch(`/api/v1/rooms/${roomId}/beds`, { method: "POST", body: input });
}

export async function blockBedApi(bedId: string, input: BlockBedInput) {
  return apiFetch(`/api/v1/beds/${bedId}/block`, { method: "POST", body: input });
}

export async function unblockBedApi(bedId: string) {
  return apiFetch(`/api/v1/beds/${bedId}/unblock`, { method: "POST" });
}
