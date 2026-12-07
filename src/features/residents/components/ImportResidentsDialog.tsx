"use client";

import { useRef, useState } from "react";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { StatusBadge } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { downloadCsv, parseCsv } from "@/lib/csv";
import type { ImportResidentRowInput } from "@/schemas/residents";
import { useImportResidents } from "../hooks/use-residents";
import type { ResidentImportResponse } from "../types";

interface ImportResidentsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const HEADER_ALIASES: Record<string, keyof ImportResidentRowInput> = {
  fullname: "fullName",
  full_name: "fullName",
  "full name": "fullName",
  name: "fullName",
  phone: "phone",
  mobile: "phone",
  email: "email",
  emergencyname: "emergencyName",
  emergency_name: "emergencyName",
  "emergency name": "emergencyName",
  "emergency contact": "emergencyName",
  "emergency contact name": "emergencyName",
  emergencyphone: "emergencyPhone",
  emergency_phone: "emergencyPhone",
  "emergency phone": "emergencyPhone",
  idtype: "idType",
  id_type: "idType",
  "id type": "idType",
  idlast4: "idLast4",
  id_last4: "idLast4",
  "id last 4": "idLast4",
  "id last4": "idLast4",
};

function mapCsvToResidentRows(headers: string[], rawRows: string[][]): ImportResidentRowInput[] {
  const columnMap = headers.map((h) => HEADER_ALIASES[h.trim().toLowerCase()] ?? null);
  return rawRows.slice(0, 200).map((cells) => {
    const row: ImportResidentRowInput = {
      fullName: "",
      phone: "",
      email: "",
      emergencyName: "",
      emergencyPhone: "",
      idType: "",
      idLast4: "",
    };
    columnMap.forEach((field, idx) => {
      if (field) {
        row[field] = cells[idx] ?? "";
      }
    });
    return row;
  });
}

export function ImportResidentsDialog({ open, onOpenChange }: ImportResidentsDialogProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const importMutation = useImportResidents();

  const [fileName, setFileName] = useState<string | null>(null);
  const [parsedRows, setParsedRows] = useState<ImportResidentRowInput[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ResidentImportResponse | null>(null);

  function resetState() {
    setFileName(null);
    setParsedRows([]);
    setParseError(null);
    setPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      resetState();
    }
    onOpenChange(nextOpen);
  }

  function handleDownloadSample() {
    downloadCsv(
      "residents-import-sample.csv",
      ["fullName", "phone", "email", "emergencyName", "emergencyPhone", "idType", "idLast4"],
      [
        [
          "Ritvik Nair",
          "9830100001",
          "ritvik.nair@example.com",
          "Suresh Nair",
          "9830109001",
          "PAN",
          "7821",
        ],
        [
          "Tanvi Kulkarni",
          "9830100002",
          "tanvi.k@example.com",
          "Madhav Kulkarni",
          "9830109002",
          "PASSPORT",
          "4410",
        ],
        ["Samarth Bhat", "9830100003", "", "Kavita Bhat", "9830109003", "DL", "9032"],
        [
          "Nandini Rao",
          "9830100004",
          "nandini.rao@example.com",
          "Prakash Rao",
          "9830109004",
          "VOTER_ID",
          "5518",
        ],
      ]
    );
  }

  function handleDownloadErrorSample() {
    downloadCsv(
      "residents-import-errors-sample.csv",
      ["fullName", "phone", "email", "emergencyName", "emergencyPhone", "idType", "idLast4"],
      [
        [
          "Aarush Sen",
          "9830200001",
          "aarush.sen@example.com",
          "Debashish Sen",
          "9830209001",
          "PAN",
          "8123",
        ],
        ["Duplicate Phone Row", "9830200001", "", "Guardian", "9830209002", "DL", "4567"],
        ["Invalid Phone & ID", "--------", "bad-email", "Parent", "123", "PAN", "12"],
      ]
    );
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setParseError(null);
    setPreview(null);
    setFileName(file.name);

    const text = await file.text();
    const { headers, rows } = parseCsv(text);

    if (headers.length === 0 || rows.length === 0) {
      setParsedRows([]);
      setParseError("CSV file is empty or missing data rows.");
      return;
    }

    const mapped = mapCsvToResidentRows(headers, rows);
    const hasRequiredFields = headers.some(
      (h) => HEADER_ALIASES[h.trim().toLowerCase()] === "fullName"
    );
    if (!hasRequiredFields) {
      setParsedRows([]);
      setParseError(
        "Missing expected columns. Download the sample CSV to see the required header names."
      );
      return;
    }

    setParsedRows(mapped);
    try {
      const res = await importMutation.mutateAsync({
        mode: "preview",
        rows: mapped,
      });
      setPreview(res);
    } catch {
      // Handled by hook toast
    }
  }

  async function handleCommitImport() {
    if (parsedRows.length === 0) return;
    try {
      const res = await importMutation.mutateAsync({
        mode: "commit",
        rows: parsedRows,
      });
      setPreview(res);
    } catch {
      // Handled by hook toast
    }
  }

  function handleDownloadErrorReport() {
    if (!preview) return;
    const errorRows = preview.results.filter((r) => r.status === "ERROR");
    if (errorRows.length === 0) return;

    downloadCsv(
      "residents-import-errors.csv",
      [
        "Row #",
        "fullName",
        "phone",
        "email",
        "emergencyName",
        "emergencyPhone",
        "idType",
        "idLast4",
        "Errors",
      ],
      errorRows.map((r) => [
        r.rowNumber,
        r.fullName,
        r.phone,
        r.email,
        r.emergencyName,
        r.emergencyPhone,
        r.idType,
        r.idLast4,
        r.errors.join("; "),
      ])
    );
  }

  const isCommitted = preview?.mode === "commit";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-[8px] sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-heading">Import residents from CSV</DialogTitle>
          <DialogDescription>
            Preview and validate rows (max 200), import valid residents, and download an error
            report for invalid or duplicate entries.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-dashed border-border bg-background/60 p-3">
            <div className="flex items-center gap-2.5">
              <FileSpreadsheet className="h-5 w-5 text-muted-foreground" />
              <div className="text-sm">
                <p className="font-medium text-foreground">
                  {fileName ? fileName : "Choose a CSV file to validate"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Columns: fullName, phone, email, emergencyName, emergencyPhone, idType (PAN /
                  PASSPORT / DL / VOTER_ID / OTHER), idLast4
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-[4px]"
                onClick={handleDownloadSample}
              >
                <Download className="mr-1.5 h-3.5 w-3.5" />
                Sample CSV
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-[4px]"
                onClick={handleDownloadErrorSample}
              >
                <Download className="mr-1.5 h-3.5 w-3.5" />
                Test w/ errors CSV
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-[4px]"
                disabled={importMutation.isPending}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="mr-1.5 h-3.5 w-3.5" />
                {fileName ? "Change file" : "Select CSV"}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => void handleFileChange(e)}
              />
            </div>
          </div>

          {parseError ? (
            <p className="rounded-[4px] border border-status-danger/30 bg-status-danger/10 px-3 py-2 text-xs text-status-danger">
              {parseError}
            </p>
          ) : null}

          {preview ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-border bg-background/50 px-3 py-2 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <span>
                    Total rows: <strong className="text-foreground">{preview.totalCount}</strong>
                  </span>
                  <span className="text-status-success">
                    {isCommitted ? "Created" : "Valid"}:{" "}
                    <strong>{isCommitted ? preview.createdCount : preview.validCount}</strong>
                  </span>
                  <span className={preview.failedCount > 0 ? "text-status-danger" : ""}>
                    Errors: <strong>{preview.failedCount}</strong>
                  </span>
                </div>

                {preview.failedCount > 0 ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    className="rounded-[4px] text-status-danger"
                    onClick={handleDownloadErrorReport}
                  >
                    <Download className="mr-1 h-3 w-3" />
                    Error report CSV ({preview.failedCount})
                  </Button>
                ) : null}
              </div>

              <div className="max-h-72 overflow-auto rounded-[4px] border border-border">
                <Table>
                  <TableHeader className="sticky top-0 bg-surface">
                    <TableRow>
                      <TableHead className="w-14">#</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>ID</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Validation</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {preview.results.map((row) => (
                      <TableRow key={row.rowNumber}>
                        <TableCell className="tabular-nums-data text-xs text-muted-foreground">
                          {row.rowNumber}
                        </TableCell>
                        <TableCell className="font-medium text-foreground">
                          {row.fullName || "Missing"}
                        </TableCell>
                        <TableCell className="tabular-nums-data text-xs">
                          {row.phone || "Missing"}
                        </TableCell>
                        <TableCell className="tabular-nums-data text-xs">
                          {row.idType || "?"} {row.idLast4 ? `****${row.idLast4}` : ""}
                        </TableCell>
                        <TableCell>
                          <StatusBadge
                            label={
                              row.status === "CREATED"
                                ? "Created"
                                : row.status === "VALID"
                                  ? "Valid"
                                  : "Error"
                            }
                            variant={row.status === "ERROR" ? "danger" : "success"}
                          />
                        </TableCell>
                        <TableCell className="max-w-xs text-xs text-status-danger">
                          {row.errors.length > 0 ? (
                            row.errors.join("; ")
                          ) : (
                            <span className="text-muted-foreground">Ready</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            className="rounded-[4px]"
            onClick={() => handleOpenChange(false)}
          >
            {isCommitted ? "Done" : "Cancel"}
          </Button>
          {!isCommitted ? (
            <Button
              type="button"
              className="rounded-[4px]"
              disabled={!preview || preview.validCount === 0 || importMutation.isPending}
              onClick={() => void handleCommitImport()}
            >
              {importMutation.isPending
                ? "Processing..."
                : `Import ${preview?.validCount ?? 0} valid resident${preview?.validCount === 1 ? "" : "s"}`}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
