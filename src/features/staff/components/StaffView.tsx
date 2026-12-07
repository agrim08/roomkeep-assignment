"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Lock, Pencil, ShieldCheck, UserCheck, UserMinus, UserPlus } from "lucide-react";
import { ConfirmDialog, EmptyState, ErrorState, StatusBadge } from "@/components/common";
import { PageHeader } from "@/components/layout";
import { useProperty } from "@/components/providers/AppProviders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { STAFF_FILTER_ROLES } from "@/schemas/staff";
import { useStaffList, useUpdateStaff } from "../hooks/use-staff";
import type { StaffFilters, StaffMemberItem, StaffRole } from "../types";
import { EditStaffDialog } from "./EditStaffDialog";
import { InviteStaffDialog } from "./InviteStaffDialog";

export function StaffView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { userRole } = useProperty();
  const isOwner = userRole === "OWNER";

  const [inviteOpen, setInviteOpen] = useState(false);
  const [editing, setEditing] = useState<StaffMemberItem | null>(null);
  const [statusTarget, setStatusTarget] = useState<StaffMemberItem | null>(null);
  const [statusReason, setStatusReason] = useState("");

  const filters: StaffFilters = {
    page: Number(searchParams.get("page") || "1"),
    role: (searchParams.get("role") as StaffRole) || undefined,
    status: (searchParams.get("status") as StaffFilters["status"]) || undefined,
    q: searchParams.get("q") || undefined,
  };

  const { data, isLoading, isError, error, refetch } = useStaffList(filters, isOwner);
  const updateStaff = useUpdateStaff();

  const [searchInput, setSearchInput] = useState(filters.q ?? "");
  const debouncedSearch = useDebouncedValue(searchInput, 400);

  useEffect(() => {
    const currentQ = searchParams.get("q") ?? "";
    const nextQ = debouncedSearch.trim();
    if (currentQ === nextQ) return;
    const next = new URLSearchParams(searchParams.toString());
    if (nextQ) next.set("q", nextQ);
    else next.delete("q");
    next.set("page", "1");
    const qs = next.toString();
    window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
  }, [debouncedSearch, pathname, searchParams]);

  function updateParams(updates: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (!v || v === "ALL") next.delete(k);
      else next.set(k, v);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  async function handleConfirmStatusToggle() {
    if (!statusTarget) return;
    await updateStaff.mutateAsync({
      staffId: statusTarget.id,
      input: {
        isActive: !statusTarget.isActive,
        reason: statusReason.trim() || undefined,
      },
    });
    setStatusTarget(null);
    setStatusReason("");
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Staff & Access"
        description="Invite team members, assign properties, and revoke inactive access."
        actions={
          isOwner ? (
            <Button type="button" className="rounded-[4px]" onClick={() => setInviteOpen(true)}>
              <UserPlus className="mr-1.5 h-4 w-4" />
              Invite staff
            </Button>
          ) : null
        }
      />

      {!isOwner ? (
        <EmptyState
          icon={<Lock className="h-5 w-5" />}
          title="Owner access required"
          description="Only the organization Owner can invite staff members or revoke access."
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 rounded-[8px] border border-border bg-surface p-3">
            <Input
              placeholder="Search name or email..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-60 rounded-[4px]"
            />

            <Select
              value={filters.role ?? "ALL"}
              onValueChange={(v) => updateParams({ role: v, page: "1" })}
            >
              <SelectTrigger className="w-44 rounded-[4px]">
                <SelectValue placeholder="All roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All roles</SelectItem>
                {STAFF_FILTER_ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.status ?? "ALL"}
              onValueChange={(v) => updateParams({ status: v, page: "1" })}
            >
              <SelectTrigger className="w-40 rounded-[4px]">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="INACTIVE">Revoked</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <div className="space-y-3 rounded-[8px] border border-border bg-surface p-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-10 w-full rounded-[4px]" />
              ))}
            </div>
          ) : isError ? (
            <ErrorState
              message={error instanceof Error ? error.message : "Could not load staff list."}
              onRetry={() => void refetch()}
            />
          ) : !data || data.data.length === 0 ? (
            <EmptyState
              icon={<ShieldCheck className="h-5 w-5" />}
              title="No staff members match filters"
              description="Invite a staff account or adjust your filters."
            />
          ) : (
            <div className="rounded-[8px] border border-border bg-surface">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="sticky top-0 bg-surface">
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Properties</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.data.map((member) => (
                      <TableRow key={member.id}>
                        <TableCell>
                          <p className="font-medium text-foreground">{member.name}</p>
                          <p className="text-xs text-muted-foreground">{member.email}</p>
                        </TableCell>
                        <TableCell>
                          <StatusBadge
                            label={member.role}
                            variant={member.role === "OWNER" ? "info" : "neutral"}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {member.properties.length === 0 ? (
                              <span className="text-xs text-muted-foreground">None assigned</span>
                            ) : (
                              member.properties.map((p) => (
                                <span
                                  key={p.id}
                                  className="rounded-[4px] border border-border bg-background px-1.5 py-0.5 text-xs text-muted-foreground"
                                >
                                  {p.code}
                                </span>
                              ))
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <StatusBadge
                            label={member.isActive ? "Active" : "Revoked"}
                            variant={member.isActive ? "success" : "danger"}
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          {member.role === "OWNER" ? (
                            <span className="text-xs text-muted-foreground">Org owner</span>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                className="rounded-[4px]"
                                onClick={() => setEditing(member)}
                              >
                                <Pencil className="mr-1 h-3 w-3" />
                                Edit
                              </Button>
                              {member.isActive ? (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="xs"
                                  className="rounded-[4px] text-status-danger hover:text-status-danger"
                                  onClick={() => {
                                    setStatusReason("");
                                    setStatusTarget(member);
                                  }}
                                >
                                  <UserMinus className="mr-1 h-3 w-3" />
                                  Revoke
                                </Button>
                              ) : (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="xs"
                                  className="rounded-[4px] text-status-success hover:text-status-success"
                                  onClick={() => {
                                    setStatusReason("");
                                    setStatusTarget(member);
                                  }}
                                >
                                  <UserCheck className="mr-1 h-3 w-3" />
                                  Restore
                                </Button>
                              )}
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
                <span>
                  Showing {data.data.length} of {data.meta.total} staff accounts
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    className="rounded-[4px]"
                    disabled={data.meta.page <= 1}
                    onClick={() => updateParams({ page: String(data.meta.page - 1) })}
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    className="rounded-[4px]"
                    disabled={data.meta.page * data.meta.pageSize >= data.meta.total}
                    onClick={() => updateParams({ page: String(data.meta.page + 1) })}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      <InviteStaffDialog open={inviteOpen} onOpenChange={setInviteOpen} />
      <EditStaffDialog staff={editing} onOpenChange={(open) => !open && setEditing(null)} />

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onOpenChange={(open) => !open && setStatusTarget(null)}
        title={statusTarget?.isActive ? "Revoke staff access" : "Restore staff access"}
        description={
          statusTarget?.isActive
            ? `${statusTarget.name} (${statusTarget.email}) will immediately be locked out on their next request.`
            : `Restore access for ${statusTarget?.name ?? ""} (${statusTarget?.email ?? ""}).`
        }
        confirmLabel={statusTarget?.isActive ? "Revoke access" : "Restore access"}
        variant={statusTarget?.isActive ? "destructive" : "default"}
        isPending={updateStaff.isPending}
        onConfirm={handleConfirmStatusToggle}
      >
        <div className="space-y-1.5">
          <Label htmlFor="staff-status-reason">Reason (optional)</Label>
          <Input
            id="staff-status-reason"
            placeholder="Left company / role change"
            value={statusReason}
            onChange={(e) => setStatusReason(e.target.value)}
            className="rounded-[4px]"
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
