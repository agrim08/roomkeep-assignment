"use client";

import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { ASSIGNABLE_STAFF_ROLES, inviteStaffSchema, type InviteStaffInput } from "@/schemas/staff";
import { useInviteStaff } from "../hooks/use-staff";

interface InviteStaffDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function generateTempPassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#";
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

export function InviteStaffDialog({ open, onOpenChange }: InviteStaffDialogProps) {
  const { properties, propertyId } = useProperty();
  const inviteStaff = useInviteStaff();

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<InviteStaffInput>({
    resolver: zodResolver(inviteStaffSchema),
    defaultValues: {
      name: "",
      email: "",
      role: "ADMIN",
      password: "",
      propertyIds: propertyId ? [propertyId] : [],
    },
  });

  const selectedRole = useWatch({ control, name: "role" });
  const selectedPropertyIds = useWatch({ control, name: "propertyIds" });

  useEffect(() => {
    if (open) {
      const defaultProp = propertyId ? [propertyId] : properties[0] ? [properties[0].id] : [];
      reset({
        name: "",
        email: "",
        role: "ADMIN",
        password: "",
        propertyIds: defaultProp,
      });
    }
  }, [open, propertyId, properties, reset]);

  function toggleProperty(id: string) {
    const exists = selectedPropertyIds.includes(id);
    const next = exists
      ? selectedPropertyIds.filter((item) => item !== id)
      : [...selectedPropertyIds, id];
    setValue("propertyIds", next, { shouldValidate: true });
  }

  async function onSubmit(values: InviteStaffInput) {
    try {
      await inviteStaff.mutateAsync(values);
      onOpenChange(false);
    } catch {
      // Handled by hook toast
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[8px] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading">Invite staff member</DialogTitle>
          <DialogDescription>
            Create a staff login scoped to selected properties in your organization.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="staff-name">Full name</Label>
            <Input
              id="staff-name"
              placeholder="Priya Verma"
              className="rounded-[4px]"
              {...register("name")}
            />
            {errors.name ? (
              <p className="text-xs text-status-danger">{errors.name.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="staff-email">Email</Label>
            <Input
              id="staff-email"
              type="email"
              placeholder="priya@roomkeep.in"
              className="rounded-[4px]"
              {...register("email")}
            />
            {errors.email ? (
              <p className="text-xs text-status-danger">{errors.email.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label>Role</Label>
            <Select
              value={selectedRole}
              onValueChange={(v) =>
                setValue("role", v as (typeof ASSIGNABLE_STAFF_ROLES)[number], {
                  shouldValidate: true,
                })
              }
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
            <div className="flex items-center justify-between">
              <Label htmlFor="staff-password">Initial password</Label>
              <button
                type="button"
                className="text-xs font-medium text-accent hover:underline"
                onClick={() =>
                  setValue("password", generateTempPassword(), { shouldValidate: true })
                }
              >
                Generate
              </button>
            </div>
            <Input
              id="staff-password"
              type="text"
              placeholder="Minimum 8 characters"
              className="rounded-[4px] font-mono text-sm"
              {...register("password")}
            />
            {errors.password ? (
              <p className="text-xs text-status-danger">{errors.password.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label>Assigned properties</Label>
            <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-[4px] border border-border p-2.5">
              {properties.map((prop) => {
                const checked = selectedPropertyIds.includes(prop.id);
                return (
                  <label key={prop.id} className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleProperty(prop.id)}
                      className="h-4 w-4 rounded-[4px]"
                    />
                    <span>
                      {prop.name}{" "}
                      <span className="text-xs text-muted-foreground">({prop.code})</span>
                    </span>
                  </label>
                );
              })}
            </div>
            {errors.propertyIds ? (
              <p className="text-xs text-status-danger">{errors.propertyIds.message}</p>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="rounded-[4px]"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" className="rounded-[4px]" disabled={inviteStaff.isPending}>
              {inviteStaff.isPending ? "Inviting..." : "Invite staff"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
