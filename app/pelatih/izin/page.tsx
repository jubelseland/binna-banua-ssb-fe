"use client";

import React, { useState, useMemo, useEffect } from "react";
import { toast } from "sonner";
import { Filter, Loader2, Plus } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import {
  useCoachStudentLeaves,
  useApproveStudentLeave,
  useRejectStudentLeave,
} from "@/lib/api/coach/use-coach";
import {
  useEmployeeLeaves,
  useApproveEmployeeLeave,
  useRejectEmployeeLeave,
} from "@/lib/api/employee/use-employee";
import { CreateEmployeeLeaveModal } from "@/components/features/employee/create-employee-leave-modal";
import {
  useUnreadStudentLeavesCount,
  useUnreadEmployeeLeavesCount,
  markStudentLeavesAsSeen,
  markEmployeeLeavesAsSeen,
} from "@/lib/utils/coach-notification-tracker";

import { usePwaUserStore } from "@/store/pwa-user-store";

import type { IzinRequest, IzinStatus, ViewScope } from "./_utils";
import { parseLeaveItem, parseEmployeeLeaveItem } from "./_utils";
import { CoachIzinHeader } from "./_components/coach-izin-header";
import { CoachIzinStats } from "./_components/coach-izin-stats";
import { CoachIzinFilterBar } from "./_components/coach-izin-filter-bar";
import { CoachIzinCard } from "./_components/coach-izin-card";
import { StudentLeaveDetailModal } from "./_components/student-leave-detail-modal";
import { EmployeeLeaveDetailModal } from "./_components/employee-leave-detail-modal";

export default function CoachIzinPage() {
  const { t } = useTranslation();
  const user = usePwaUserStore((state) => state.user);

  // Cek apakah user memiliki hak akses Admin
  const roleStr = String(user?.role || "").toLowerCase();
  const rolesList = (user?.roles ?? []).map((r) => String(r).toLowerCase());
  const isAdmin = Boolean(
    roleStr === "admin" ||
    roleStr === "superadmin" ||
    roleStr === "super admin" ||
    roleStr === "administrator" ||
    user?.active_actor === "admin" ||
    rolesList.some((r) => /admin|superadmin|management|administrator/i.test(r))
  );

  // Mode tampilan: "siswa" (pelatih review izin siswa) atau "pegawai" (pegawai ajukan & riwayat cuti)
  const [viewScope, setViewScope] = useState<ViewScope>("siswa");
  const [isCreateLeaveOpen, setIsCreateLeaveOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<"semua" | IzinStatus>("semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLeaveId, setSelectedLeaveId] = useState<string | null>(null);
  const [selectedEmployeeLeaveId, setSelectedEmployeeLeaveId] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  // Ambil data pengajuan izin siswa real dari API (GET /pwa/employee/student-leaves)
  const {
    data: rawLeaves,
    isLoading: isLoadingStudentLeaves,
    refetch: refetchStudentLeaves,
    isRefetching: isRefetchingStudentLeaves,
  } = useCoachStudentLeaves(undefined, { enabled: true });

  // Ambil data cuti/izin pegawai real dari API (GET /pwa/employee/leaves)
  const {
    data: rawEmployeeLeaves,
    isLoading: isLoadingEmpLeaves,
    refetch: refetchEmpLeaves,
    isRefetching: isRefetchingEmpLeaves,
  } = useEmployeeLeaves(undefined, { enabled: viewScope === "pegawai" });

  const approveStudentMutation = useApproveStudentLeave();
  const rejectStudentMutation = useRejectStudentLeave();
  const approveEmployeeMutation = useApproveEmployeeLeave();
  const rejectEmployeeMutation = useRejectEmployeeLeave();

  const studentRequests: IzinRequest[] = useMemo(() => {
    if (!rawLeaves) return [];
    let list: any[] = [];
    if (Array.isArray(rawLeaves)) {
      list = rawLeaves;
    } else if (Array.isArray((rawLeaves as any)?.data)) {
      list = (rawLeaves as any).data;
    } else if (Array.isArray((rawLeaves as any)?.data?.data)) {
      list = (rawLeaves as any).data.data;
    } else if (Array.isArray((rawLeaves as any)?.student_leaves)) {
      list = (rawLeaves as any).student_leaves;
    } else if (Array.isArray((rawLeaves as any)?.leaves)) {
      list = (rawLeaves as any).leaves;
    } else if (Array.isArray((rawLeaves as any)?.items)) {
      list = (rawLeaves as any).items;
    }
    return list.map(parseLeaveItem);
  }, [rawLeaves]);

  const employeeRequests: IzinRequest[] = useMemo(() => {
    if (!rawEmployeeLeaves) return [];
    let list: any[] = [];
    if (Array.isArray(rawEmployeeLeaves)) {
      list = rawEmployeeLeaves;
    } else if (Array.isArray((rawEmployeeLeaves as any)?.data)) {
      list = (rawEmployeeLeaves as any).data;
    } else if (Array.isArray((rawEmployeeLeaves as any)?.data?.data)) {
      list = (rawEmployeeLeaves as any).data.data;
    } else if (Array.isArray((rawEmployeeLeaves as any)?.leaves)) {
      list = (rawEmployeeLeaves as any).leaves;
    } else if (Array.isArray((rawEmployeeLeaves as any)?.items)) {
      list = (rawEmployeeLeaves as any).items;
    }
    return list.map(parseEmployeeLeaveItem);
  }, [rawEmployeeLeaves]);

  const currentRequests = viewScope === "siswa" ? studentRequests : employeeRequests;
  const isLoading = viewScope === "siswa" ? isLoadingStudentLeaves : isLoadingEmpLeaves;
  const isRefetching = viewScope === "siswa" ? isRefetchingStudentLeaves : isRefetchingEmpLeaves;

  const handleRefresh = () => {
    if (viewScope === "siswa") {
      refetchStudentLeaves();
      toast.info("Memperbarui daftar izin siswa...", { duration: 2500 });
    } else {
      refetchEmpLeaves();
      toast.info("Memperbarui daftar cuti pegawai...", { duration: 2500 });
    }
  };

  const handleApprove = async (id: string, name: string, notes?: string) => {
    setProcessingId(id);
    const toastId = toast.loading(`Menyetujui permohonan ${name}...`);
    try {
      if (viewScope === "siswa") {
        await approveStudentMutation.mutateAsync({ id, notes: notes || "Disetujui oleh Pelatih" });
        await refetchStudentLeaves();
      } else {
        await approveEmployeeMutation.mutateAsync({ id, notes: notes || "Disetujui" });
        await refetchEmpLeaves();
      }
      toast.success(`Pengajuan ${name} berhasil disetujui.`, { id: toastId, duration: 3500 });
    } catch (err: any) {
      if (viewScope === "siswa") {
        await refetchStudentLeaves();
      } else {
        await refetchEmpLeaves();
      }
      toast.error(err?.message || `Gagal menyetujui ${name}.`, { id: toastId, duration: 4000 });
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id: string, name: string, reason?: string) => {
    setProcessingId(id);
    const fallbackReason = viewScope === "siswa" ? "Ditolak oleh Pelatih" : "Mohon lengkapi lampiran izin.";
    const finalReason = reason?.trim() || fallbackReason;
    const toastId = toast.loading(`Menolak permohonan ${name}...`);
    try {
      if (viewScope === "siswa") {
        await rejectStudentMutation.mutateAsync({ id, reason: finalReason });
        await refetchStudentLeaves();
      } else {
        await rejectEmployeeMutation.mutateAsync({ id, reason: finalReason });
        await refetchEmpLeaves();
      }
      toast.info(`Pengajuan ${name} ditolak.`, { id: toastId, duration: 3500 });
    } catch (err: any) {
      if (viewScope === "siswa") {
        await refetchStudentLeaves();
      } else {
        await refetchEmpLeaves();
      }
      toast.error(err?.message || `Gagal menolak ${name}.`, { id: toastId, duration: 4000 });
    } finally {
      setProcessingId(null);
    }
  };

  const filteredRequests = useMemo(() => {
    let list = [...currentRequests];
    if (activeTab !== "semua") {
      list = list.filter((req) => req.status === activeTab);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (req) =>
          req.name.toLowerCase().includes(q) ||
          req.ku.toLowerCase().includes(q) ||
          req.reason.toLowerCase().includes(q) ||
          req.type.toLowerCase().includes(q)
      );
    }
    return list.sort((a, b) => {
      const timeDiff = (b.timestamp || 0) - (a.timestamp || 0);
      if (timeDiff !== 0) return timeDiff;
      return String(b.id).localeCompare(String(a.id));
    });
  }, [currentRequests, activeTab, searchQuery]);

  const unreadStudentCount = useUnreadStudentLeavesCount(studentRequests);
  const unreadEmployeeCount = useUnreadEmployeeLeavesCount(employeeRequests);

  useEffect(() => {
    if (viewScope === "siswa" && studentRequests.length > 0) {
      markStudentLeavesAsSeen(studentRequests);
    }
  }, [viewScope, studentRequests]);

  useEffect(() => {
    if (viewScope === "pegawai" && employeeRequests.length > 0) {
      markEmployeeLeavesAsSeen(employeeRequests);
    }
  }, [viewScope, employeeRequests]);

  const pendingCount = useMemo(() => currentRequests.filter((r) => r.status === "pending").length, [currentRequests]);
  const approvedCount = useMemo(() => currentRequests.filter((r) => r.status === "disetujui").length, [currentRequests]);
  const rejectedCount = useMemo(() => currentRequests.filter((r) => r.status === "ditolak").length, [currentRequests]);

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      {/* HEADER */}
      <CoachIzinHeader
        viewScope={viewScope}
        onViewScopeChange={setViewScope}
        onRefresh={handleRefresh}
        isRefetching={isRefetching}
        onOpenCreateLeave={() => setIsCreateLeaveOpen(true)}
        unreadStudentCount={unreadStudentCount}
        unreadEmployeeCount={unreadEmployeeCount}
      />

      {/* SUMMARY STATS */}
      <CoachIzinStats
        pendingCount={pendingCount}
        approvedCount={approvedCount}
        rejectedCount={rejectedCount}
      />

      {/* SEARCH BAR & FILTER TABS */}
      <CoachIzinFilterBar
        viewScope={viewScope}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        activeTab={activeTab}
        onActiveTabChange={setActiveTab}
      />

      {/* LIST OF REQUESTS */}
      <div className="px-5 space-y-4">
        {isLoading ? (
          <div className="space-y-3 py-6 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
            <p className="text-xs font-medium">
              {viewScope === "pegawai"
                ? "Memuat riwayat cuti pegawai..."
                : "Memuat pengajuan izin siswa..."}
            </p>
          </div>
        ) : filteredRequests.length > 0 ? (
          filteredRequests.map((req) => (
            <CoachIzinCard
              key={req.id}
              req={req}
              viewScope={viewScope}
              isAdmin={isAdmin}
              isBusy={processingId === req.id}
              onSelect={() => {
                if (viewScope === "siswa") {
                  setSelectedLeaveId(req.id);
                } else {
                  setSelectedEmployeeLeaveId(req.id);
                }
              }}
              onApprove={(id, name) => handleApprove(id, name)}
              onReject={(id, name) => handleReject(id, name)}
            />
          ))
        ) : (
          <div className="bg-white border border-dashed border-slate-200 rounded-3xl p-8 flex flex-col items-center justify-center text-center shadow-xs">
            <Filter className="w-10 h-10 text-slate-300 mb-3" />
            <h4 className="text-[13px] font-bold text-slate-600">
              {viewScope === "pegawai" ? "Belum Ada Permohonan Cuti" : t("coach_leave_empty_title") || "Tidak Ada Pengajuan"}
            </h4>
            <p className="text-[11px] text-slate-400 mt-1 max-w-xs">
              {viewScope === "pegawai"
                ? "Anda belum memiliki riwayat pengajuan cuti atau izin kerja."
                : `${t("coach_leave_empty_desc") || "Belum ada pengajuan izin dalam kategori"} "${activeTab}"`}
            </p>
            {viewScope === "pegawai" && (
              <button
                type="button"
                onClick={() => setIsCreateLeaveOpen(true)}
                className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm flex items-center space-x-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Ajukan Cuti Sekarang</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* DETAIL MODAL (UNTUK PELATIH MENINJAU IZIN SISWA) */}
      {selectedLeaveId && (
        <StudentLeaveDetailModal
          leaveId={selectedLeaveId}
          onClose={() => setSelectedLeaveId(null)}
          onApprove={handleApprove}
          onReject={handleReject}
          isBusy={Boolean(processingId)}
        />
      )}

      {/* DETAIL MODAL (DETAIL CUTI PEGAWAI DARI GET /pwa/employee/leaves/:id) */}
      {selectedEmployeeLeaveId && (
        <EmployeeLeaveDetailModal
          leaveId={selectedEmployeeLeaveId}
          initialData={employeeRequests.find((r) => r.id === selectedEmployeeLeaveId)}
          onClose={() => setSelectedEmployeeLeaveId(null)}
          onCanceled={() => refetchEmpLeaves()}
          isAdmin={isAdmin}
          onApprove={handleApprove}
          onReject={handleReject}
          isBusy={Boolean(processingId)}
        />
      )}

      {/* MODAL PENGAJUAN CUTI PEGAWAI */}
      <CreateEmployeeLeaveModal
        isOpen={isCreateLeaveOpen}
        onClose={() => setIsCreateLeaveOpen(false)}
        onSuccess={() => refetchEmpLeaves()}
      />
    </div>
  );
}
