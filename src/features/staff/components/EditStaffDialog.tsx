"use client";

import { useState } from "react";
import { useProperty } from "@/components/providers/AppProviders";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ASSIGNABLE_STAFF_ROLES } from "@/schemas/staff";
import { useUpdateStaff } from "../hooks/use-staff";
import type { StaffMemberItem } from "../types";

interface EditStaffDialogProps {
  staff: StaffMemberItem | null;
  onOpenChange: (open: boolean) => void;
}

function EditStaffForm({ staff, onClose }: { staff: StaffMemberItem; onClose: () => void }) {
  const { properties } = useProperty();
  const updateStaff = useUpdateStaff();

  const [name, setName] = useState(staff.name);
  const [role, setRole] = useState<(typeof ASSIGNABLE_STAFF_ROLES)[number]>(
    staff.role === "OWNER" ? "ADMIN" : (staff.role as (typeof ASSIGNABLE_STAFF_ROLES)[number])
  );
  const [propertyIds, setPropertyIds] = useState<string[]>(staff.properties.map((p) => p.id));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function toggleProperty(id: string) {
    setPropertyIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleSave() {
    if (name.trim().length < 2) {
      setErrorMsg("Name must be at least 2 characters.");
      return;
    }
    if (propertyIds.length === 0) {
      setErrorMsg("Select at least one property.");
      return;
    }
    setErrorMsg(null);
    try {
      await updateStaff.mutateAsync({
        staffId: staff.id,
        input: {
          name: name.trim(),
          role,
          propertyIds,
        },
      });
      onClose();
    } catch {
      // Handled by hook toast
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="font-heading">Edit staff permissions</DialogTitle>
        <DialogDescription>
          Update role and property assignments for {staff.email}.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="edit-staff-name">Full name</Label>
          <Input
            id="edit-staff-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-[4px]"
          />
        </div>

        <div className="space-y-1.5">
          <Label>Role</Label>
          <Select
            value={role}
            onValueChange={(v) => setRole(v as (typeof ASSIGNABLE_STAFF_ROLES)[number])}
          >
            <SelectTrigger className="rounded-[4px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ADMIN">Admin</SelectItem>
              <SelectItem value="ACCOUNTANT">Accountant</SelectItem>
              <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Assigned properties</Label>
          <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-[4px] border border-border p-2.5">
            {properties.map((prop) => {
              const checked = propertyIds.includes(prop.id);
              return (
                <label key={prop.id} className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleProperty(prop.id)}
                    className="h-4 w-4 rounded-[4px]"
                  />
                  <span>
                    {prop.name} <span className="text-xs text-muted-foreground">({prop.code})</span>
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {errorMsg ? <p className="text-xs text-status-danger">{errorMsg}</p> : null}
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" className="rounded-[4px]" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="button"
          className="rounded-[4px]"
          disabled={updateStaff.isPending}
          onClick={() => void handleSave()}
        >
          {updateStaff.isPending ? "Saving..." : "Save changes"}
        </Button>
      </DialogFooter>
    </>
  );
}

export function EditStaffDialog({ staff, onOpenChange }: EditStaffDialogProps) {
  return (
    <Dialog open={Boolean(staff)} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[8px] sm:max-w-md">
        {staff ? (
          <EditStaffForm key={staff.id} staff={staff} onClose={() => onOpenChange(false)} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
