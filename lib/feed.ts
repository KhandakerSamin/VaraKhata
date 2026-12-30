import {
  monthKey,
  monthLabel,
  seatLocation,
  type Gender,
  type ListingType,
  type State,
} from "./store";

/** One card on the public To-Let feed, from a manager seat or a posted listing. */
export interface FeedItem {
  id: string;
  source: "seat" | "listing";
  seatId?: string;
  listingId?: string;
  buildingId?: string;
  verified: boolean;
  held: boolean;
  utilityMeter: boolean;
  title: string;
  area: string;
  type: ListingType;
  gender: Gender;
  rent: number;
  utility: number;
  advanceMonths: number;
  availableLabel: string;
  availableNow: boolean;
  contactName: string;
  contactPhone: string;
  details?: string;
}

function nextMonthLabel() {
  const now = new Date();
  return monthLabel(monthKey(new Date(now.getFullYear(), now.getMonth() + 1, 1)));
}

/** Vacant + freeing manager seats, plus published public listings. */
export function feedItems(state: State): FeedItem[] {
  const items: FeedItem[] = [];
  const now = new Date();
  const heldIds = new Set(
    (state.holds ?? [])
      .filter((h) => h.status === "active" && new Date(h.expiresAt) > now)
      .map((h) => h.feedItemId),
  );
  const hidden = new Set(state.hiddenFeedIds ?? []);

  for (const seat of state.seats) {
    const tenant = state.tenants.find((t) => t.id === seat.tenantId);
    const freeing = tenant?.status === "notice";
    if (seat.tenantId && !freeing) continue;
    const room = state.rooms.find((r) => r.id === seat.roomId);
    const building = room && state.buildings.find((b) => b.id === room.buildingId);
    if (!room || !building) continue;
    items.push({
      id: `seat-${seat.id}`,
      source: "seat",
      seatId: seat.id,
      buildingId: building.id,
      verified: !!building.listingsVerified,
      held: heldIds.has(`seat-${seat.id}`),
      utilityMeter: building.utilityMode === "meter",
      title: seatLocation(state, seat.id),
      area: building.area,
      type: room.mode === "whole" ? "room" : "seat",
      gender: building.gender ?? "any",
      rent: seat.rent,
      utility: building.utilityMode === "separate" ? building.utilityAmount : 0,
      advanceMonths: building.advanceMonths,
      availableLabel: freeing ? nextMonthLabel() : "Now",
      availableNow: !freeing,
      contactName: building.name,
      contactPhone: building.bkashNumber ?? "",
    });
  }

  for (const l of state.listings) {
    if (l.status !== "published") continue;
    const availableNow = new Date(l.availableDate) <= new Date();
    items.push({
      id: `listing-${l.id}`,
      source: "listing",
      listingId: l.id,
      verified: !!l.verified,
      held: heldIds.has(`listing-${l.id}`),
      utilityMeter: false,
      title: `${l.type === "seat" ? "Seat" : "Room"} in ${l.area}`,
      area: l.area,
      type: l.type,
      gender: l.gender,
      rent: l.rent,
      utility: l.utility,
      advanceMonths: l.advanceMonths,
      availableLabel: availableNow
        ? "Now"
        : new Date(l.availableDate).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
      availableNow,
      contactName: l.posterName,
      contactPhone: l.phone,
      details: l.details,
    });
  }

  return items.filter((i) => !hidden.has(i.id)).sort(
    (a, b) => Number(b.availableNow) - Number(a.availableNow) || a.rent - b.rent,
  );
}

/** Does a feed item match a waitlist/alert request? */
export function matchesWaitlist(
  item: FeedItem,
  w: { area: string; budget: number; type: ListingType; gender: Gender },
) {
  return (
    item.area.toLowerCase() === w.area.toLowerCase() &&
    item.rent <= w.budget &&
    item.type === w.type &&
    (w.gender === "any" || item.gender === "any" || item.gender === w.gender)
  );
}
