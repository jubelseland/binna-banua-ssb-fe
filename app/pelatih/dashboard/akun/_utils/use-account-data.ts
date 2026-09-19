/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useMe, useLogout } from "@/lib/auth/use-me";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { useTranslation } from "@/store/i18n-store";
import { resolveAvatarUrl } from "@/lib/auth/config";
import {
  useCoachProfile,
  useStaffOrCoachProfile,
} from "@/lib/api/coach/use-coach";
import { useEmployeeProfile } from "@/lib/api/employee/use-employee";
import { coachService } from "@/lib/api/coach/coach.service";
import { employeeService } from "@/lib/api/employee/employee.service";
import type { CoachProfileFormData } from "./types";
import {
  buildCoachData,
  calculateAgeDisplay,
  formatBirthDateDisplay,
  mergeAccountProfile,
  normalizeReligion,
  resolveAccountApiProfile,
  resolveGenderVal,
  sanitizeVal,
} from "./account-helpers";

export function useAccountData() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const logout = useLogout();
  const { data: me } = useMe();
  const storedUser = usePwaUserStore((state) => state.user);
  const user = me ?? storedUser;
  const { t, lang, toggleLanguage } = useTranslation();

  const isStaff =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" &&
      (user?.role === "employee" || user?.role === "admin"));

  const { data: coachApiProfile, isLoading: isCoachLoading } = useCoachProfile({
    enabled: !isStaff,
  });
  const { data: employeeApiProfile, isLoading: isEmpLoading } =
    useEmployeeProfile({ enabled: isStaff });
  const { data: staffApiProfile, isLoading: isStaffLoading } =
    useStaffOrCoachProfile();

  const apiProfile = useMemo(() => {
    return resolveAccountApiProfile(
      isStaff,
      staffApiProfile,
      employeeApiProfile,
      coachApiProfile,
      user
    );
  }, [coachApiProfile, employeeApiProfile, staffApiProfile, isStaff, user]);

  const isProfileLoading = isStaff
    ? isStaffLoading || isEmpLoading
    : isCoachLoading;

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editedProfile, setEditedProfile] =
    useState<Partial<CoachProfileFormData> | null>(null);

  const localSavedProfile = useMemo(() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem(
        `coach_profile_custom_${user?.id || "default"}`
      );
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, [user?.id]);

  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran foto maksimal 5 MB");
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setPhotoPreview(previewUrl);
    setIsUploadingPhoto(true);
    const toastId = toast.loading("Mengunggah foto profil...");

    try {
      const res = await coachService.uploadPhoto(file);
      const uploadedUrl =
        res?.data?.photo_url ||
        res?.data?.photo_path ||
        res?.data?.avatar_url ||
        res?.data?.url ||
        res?.photo_url ||
        res?.photo_path ||
        res?.avatar_url ||
        res?.url;

      if (uploadedUrl) {
        const store = usePwaUserStore.getState();
        if (store.user) {
          store.updateUser({
            avatar_url: uploadedUrl,
            profiles: {
              ...store.user.profiles,
              coach: {
                ...(store.user.profiles?.coach || {}),
                photo_url: uploadedUrl,
                photo_path: uploadedUrl,
              },
            },
          });
        }
      }

      await queryClient.invalidateQueries({ queryKey: ["coach", "me"] });
      await queryClient.invalidateQueries({ queryKey: ["employee", "me"] });
      await queryClient.invalidateQueries({ queryKey: ["auth", "me"] });

      toast.success("Foto profil berhasil diperbarui!", {
        id: toastId,
        duration: 3500,
      });
    } catch (err: any) {
      console.error("Upload foto ke backend gagal:", err);
      if (isStaff) {
        try {
          const empRes = await employeeService.uploadPhoto(file);
          const empUrl =
            empRes?.data?.photo_url ||
            empRes?.data?.photo_path ||
            empRes?.data?.avatar_url ||
            empRes?.data?.url ||
            empRes?.photo_url ||
            empRes?.photo_path;

          if (empUrl) {
            const store = usePwaUserStore.getState();
            if (store.user) {
              store.updateUser({
                avatar_url: empUrl,
                profiles: {
                  ...store.user.profiles,
                  employee: {
                    ...(store.user.profiles?.employee || {}),
                    photo_url: empUrl,
                    photo_path: empUrl,
                  },
                },
              });
            }
          }
          await queryClient.invalidateQueries({ queryKey: ["employee", "me"] });
          await queryClient.invalidateQueries({ queryKey: ["coach", "me"] });
          await queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
          toast.success("Foto profil berhasil diperbarui!", {
            id: toastId,
            duration: 3500,
          });
          return;
        } catch {
          // Lanjut ke error toast
        }
      }

      setPhotoPreview(null);
      const errMsg = err?.message || "Gagal mengunggah foto profil ke server.";
      toast.error(errMsg, { id: toastId, duration: 4000 });
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const mergedProfile: Record<string, any> = useMemo(() => {
    return mergeAccountProfile(
      user,
      apiProfile,
      localSavedProfile,
      editedProfile,
      isStaff
    );
  }, [user, apiProfile, localSavedProfile, editedProfile, isStaff]);

  const birthDateDisplay = useMemo(() => {
    return formatBirthDateDisplay(
      mergedProfile,
      localSavedProfile,
      user,
      editedProfile
    );
  }, [mergedProfile, localSavedProfile, user, editedProfile]);

  const ageDisplay = useMemo(() => {
    return calculateAgeDisplay(
      mergedProfile,
      localSavedProfile,
      user,
      editedProfile
    );
  }, [mergedProfile, localSavedProfile, user, editedProfile]);

  const handleSaveProfile = async (data: CoachProfileFormData) => {
    setEditedProfile(data);

    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(
          `coach_profile_custom_${user?.id || "default"}`,
          JSON.stringify(data)
        );
      } catch (e) {
        console.warn("Save local coach profile error:", e);
      }
    }

    const genderVal = resolveGenderVal(data.gender, mergedProfile?.gender);
    const religionVal = normalizeReligion(data.religion);

    const store = usePwaUserStore.getState();
    if (store.user) {
      store.updateUser({
        name: data.fullName || store.user.name,
        profiles: {
          ...store.user.profiles,
          coach: {
            ...(store.user.profiles?.coach || {}),
            full_name: data.fullName,
            name: data.fullName,
            nickname: data.nickname,
            gender: genderVal,
            birth_place: data.birthPlace,
            birth_date: data.birthDate,
            join_date: data.joinDate,
            religion: religionVal,
            nik: data.nik,
            phone: data.phone,
            email: data.email,
            address: data.address,
            license_number: data.license,
            license: data.license,
            specialization: data.specialization,
          },
          employee: {
            ...(store.user.profiles?.employee || {}),
            full_name: data.fullName,
            name: data.fullName,
            gender: genderVal,
            birth_place: data.birthPlace,
            birth_date: data.birthDate,
            join_date: data.joinDate,
            religion: religionVal,
            phone: data.phone,
            address: data.address,
          },
        },
      });
    }

    try {
      if (isStaff) {
        const employeePayload = {
          full_name: sanitizeVal(data.fullName),
          phone: sanitizeVal(data.phone),
          address: sanitizeVal(data.address),
          birth_place: sanitizeVal(data.birthPlace),
          birth_date: sanitizeVal(data.birthDate),
          join_date: sanitizeVal(data.joinDate),
          gender: genderVal,
          religion: religionVal,
        };
        await employeeService.updateProfile(employeePayload);
      } else {
        const coachPayload = {
          full_name: sanitizeVal(data.fullName),
          name: sanitizeVal(data.fullName),
          nickname: sanitizeVal(data.nickname),
          phone: sanitizeVal(data.phone),
          email: sanitizeVal(data.email),
          gender: genderVal,
          birth_place: sanitizeVal(data.birthPlace),
          birth_date: sanitizeVal(data.birthDate),
          join_date: sanitizeVal(data.joinDate),
          religion: religionVal,
          nik: sanitizeVal(data.nik),
          address: sanitizeVal(data.address),
          license: sanitizeVal(data.license),
          specialization: data.specialization,
        };
        await coachService.updateProfile(coachPayload);
      }

      queryClient.invalidateQueries({ queryKey: ["coach", "me"] });
      queryClient.invalidateQueries({ queryKey: ["employee", "me"] });
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });

      toast.success(
        isStaff ? "Profil pegawai berhasil disimpan!" : "Profil pelatih berhasil disimpan!"
      );
    } catch (err: any) {
      const errorMsg =
        typeof err?.message === "string"
          ? err.message
          : "Gagal memperbarui profil di server.";
      console.warn("Update profile API warning:", errorMsg);
      toast.success("Profil berhasil diperbarui secara lokal!");
    }
  };

  const coachData = useMemo(() => {
    return buildCoachData(
      isStaff,
      coachApiProfile,
      mergedProfile,
      user,
      localSavedProfile,
      editedProfile,
      birthDateDisplay,
      ageDisplay
    );
  }, [
    isStaff,
    coachApiProfile,
    mergedProfile,
    user,
    localSavedProfile,
    editedProfile,
    birthDateDisplay,
    ageDisplay,
  ]);

  const avatarSrc =
    photoPreview ||
    resolveAvatarUrl(
      mergedProfile?.photo_path ||
        mergedProfile?.photo_url ||
        mergedProfile?.avatar_url ||
        user?.avatar_url
    );

  const userInitial = (
    coachData.fullName ||
    user?.name ||
    (isStaff ? "S" : "C")
  )
    .trim()
    .charAt(0)
    .toUpperCase();

  const handleLogout = async () => {
    toast.success("Berhasil Keluar", {
      description: "Sesi dihapus. Dialihkan ke halaman login...",
      duration: 1200,
    });
    await logout();
  };

  const initialFormData: CoachProfileFormData = useMemo(
    () => ({
      fullName: coachData.fullName,
      nickname: coachData.nickname,
      gender: coachData.gender,
      birthPlace:
        coachData.birthPlace !== "-" ? coachData.birthPlace : "Garut",
      birthDate:
        editedProfile?.birthDate ||
        mergedProfile?.birth_date ||
        mergedProfile?.birthdate ||
        mergedProfile?.date_of_birth ||
        mergedProfile?.dob ||
        mergedProfile?.tanggal_lahir ||
        mergedProfile?.tgl_lahir ||
        localSavedProfile?.birthDate ||
        user?.profiles?.coach?.birth_date ||
        user?.profiles?.employee?.birth_date ||
        "1990-04-12",
      religion: coachData.religion !== "-" ? coachData.religion : "Islam",
      nik: coachData.nik !== "-" ? coachData.nik : "",
      phone: coachData.phone !== "-" ? coachData.phone : "",
      email: coachData.email !== "-" ? coachData.email : "",
      address: coachData.address !== "-" ? coachData.address : "",
      specialization: coachData.specialization,
      license: coachData.license !== "-" ? coachData.license : "DEV-LIC-001",
      griisId: coachData.griisId !== "-" ? coachData.griisId : "",
      joinDate:
        editedProfile?.joinDate ||
        mergedProfile?.join_date ||
        mergedProfile?.joined_at ||
        mergedProfile?.hire_date ||
        mergedProfile?.hired_at ||
        mergedProfile?.start_date ||
        mergedProfile?.tanggal_masuk ||
        mergedProfile?.tgl_masuk ||
        mergedProfile?.tanggal_bergabung ||
        mergedProfile?.tgl_bergabung ||
        localSavedProfile?.joinDate ||
        user?.profiles?.coach?.join_date ||
        user?.profiles?.employee?.join_date ||
        "2023-01-15",
    }),
    [coachData, editedProfile, mergedProfile, localSavedProfile, user]
  );

  return {
    router,
    isStaff,
    coachData,
    avatarSrc,
    userInitial,
    isUploadingPhoto,
    isProfileLoading,
    isEditModalOpen,
    setIsEditModalOpen,
    initialFormData,
    handlePhotoChange,
    handleSaveProfile,
    handleLogout,
    toggleLanguage,
  };
}
