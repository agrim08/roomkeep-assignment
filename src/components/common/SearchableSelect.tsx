"use client";

import * as React from "react";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { Check, ChevronDown, Loader2, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface SearchableSelectOption {
  value: string;
  label: string;
}

interface SearchableSelectProps {
  value: string;
  onValueChange: (value: string, option: SearchableSelectOption) => void;
  options: SearchableSelectOption[];
  selectedLabel?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  isLoading?: boolean;
  disabled?: boolean;
  emptyText?: string;
  className?: string;
}

export function SearchableSelect({
  value,
  onValueChange,
  options,
  selectedLabel,
  placeholder = "Select an option",
  searchPlaceholder = "Search...",
  searchValue,
  onSearchChange,
  isLoading = false,
  disabled = false,
  emptyText = "No matching results.",
  className,
}: SearchableSelectProps) {
  const [open, setOpen] = React.useState(false);

  const matchedOption = options.find((opt) => opt.value === value);
  const displayLabel = matchedOption?.label ?? (value ? selectedLabel : undefined);

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (disabled) return;
        setOpen(nextOpen);
      }}
    >
      <PopoverPrimitive.Trigger
        disabled={disabled}
        className={cn(
          "flex h-9 w-full items-center justify-between gap-2 rounded-[4px] border border-input bg-surface px-3 py-1.5 text-left text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
      >
        <span className={cn("truncate", displayLabel ? "text-foreground" : "text-muted-foreground")}>
          {displayLabel ?? placeholder}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Positioner
          side="bottom"
          align="start"
          sideOffset={4}
          className="isolate z-[60] outline-none"
        >
          <PopoverPrimitive.Popup className="z-[60] w-(--anchor-width) min-w-56 overflow-hidden rounded-[8px] border border-border bg-popover text-popover-foreground shadow-md outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
            <div className="flex items-center gap-1.5 border-b border-border px-2.5 py-2">
              <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <Input
                type="text"
                autoFocus
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="h-7 border-0 bg-transparent px-1 py-0 text-xs shadow-none focus-visible:ring-0"
              />
              {isLoading ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-muted-foreground" />
              ) : searchValue ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => onSearchChange("")}
                  className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            <div className="max-h-56 overflow-y-auto p-1">
              {isLoading && options.length === 0 ? (
                <div className="px-2.5 py-4 text-center text-xs text-muted-foreground">
                  Searching...
                </div>
              ) : options.length === 0 ? (
                <div className="px-2.5 py-4 text-center text-xs text-muted-foreground">
                  {emptyText}
                </div>
              ) : (
                options.map((opt) => {
                  const isSelected = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        onValueChange(opt.value, opt);
                        setOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-[4px] px-2.5 py-1.5 text-left text-sm transition-colors hover:bg-accent hover:text-accent-foreground",
                        isSelected ? "bg-accent/70 font-medium" : ""
                      )}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected ? <Check className="h-3.5 w-3.5 shrink-0 text-brass" /> : null}
                    </button>
                  );
                })
              )}
            </div>
          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
