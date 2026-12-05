"use client";

import { Building2, Check, ChevronDown } from "lucide-react";
import { useProperty } from "@/components/providers/AppProviders";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function PropertySwitcher() {
  const { properties, activeProperty, propertyId, setPropertyId } = useProperty();

  if (properties.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-[4px] border border-border bg-background px-2.5 py-1.5 text-sm text-muted-foreground">
        <Building2 className="h-4 w-4 text-brass" />
        <span>No properties assigned</span>
      </div>
    );
  }

  if (properties.length === 1) {
    return (
      <div className="flex items-center gap-2 rounded-[4px] border border-border bg-background px-2.5 py-1.5 text-sm text-foreground">
        <Building2 className="h-4 w-4 text-brass" />
        <span className="truncate font-medium">{activeProperty?.name}</span>
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="max-w-[260px] gap-2 rounded-[4px]"
          />
        }
      >
        <Building2 className="h-4 w-4 shrink-0 text-brass" />
        <span className="truncate">{activeProperty?.name ?? "Select property"}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72 rounded-[8px]">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
            Switch hostel property
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {properties.map((property) => {
          const selected = property.id === propertyId;
          return (
            <DropdownMenuItem
              key={property.id}
              onClick={() => setPropertyId(property.id)}
              className="flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{property.name}</p>
                <p className="text-xs text-muted-foreground">{property.code}</p>
              </div>
              {selected ? <Check className="h-4 w-4 shrink-0 text-brass" /> : null}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
