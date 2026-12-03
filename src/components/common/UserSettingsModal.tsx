import React, { useState, useEffect, useRef } from "react";
import {
  X,
  User,
  Mail,
  ShieldCheck,
  Calendar,
  Check,
  Sun,
  Moon,
  Laptop,
  Languages,
  Loader2,
  Sparkles,
  Camera,
  Image as ImageIcon,
} from "lucide-react";
import { useAuth } from "@/src/context/AuthContext";
import { useLanguage } from "@/src/context/LanguageContext";
import { useTheme, ThemeMode } from "@/src/context/ThemeContext";
import { useToast } from "@/src/components/common/Toast";

interface UserSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PRESET_AVATARS = [
  { id: "gradient-blue", label: "Electric Blue", bg: "from-blue-600 to-cyan-500", url: "" },
  { id: "gradient-purple", label: "Violet Royal", bg: "from-indigo-600 to-violet-500", url: "" },
  { id: "gradient-emerald", label: "Emerald Mint", bg: "from-emerald-600 to-teal-400", url: "" },
  { id: "gradient-amber", label: "Amber Sun", bg: "from-amber-500 to-orange-500", url: "" },
  { id: "gradient-rose", label: "Crimson Rose", bg: "from-rose-600 to-pink-500", url: "" },
];

export const UserSettingsModal: React.FC<UserSettingsModalProps> = ({ isOpen, onClose }) => {
  const { currentUser, userProfile, updateUserProfile } = useAuth();
  const { t, language, setLanguage, direction } = useLanguage();
  const { theme, themeMode, setThemeMode } = useTheme();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<"profile" | "preferences">("profile");

  const currentDisplayName =
    userProfile?.displayName || currentUser?.displayName || currentUser?.email?.split("@")[0] || "";
  const currentPhotoURL = userProfile?.photoURL || currentUser?.photoURL || "";
  const currentAvatarColor = userProfile?.avatarColor || "from-blue-600 to-cyan-500";

  // Form states initialized directly
  const [displayName, setDisplayName] = useState(currentDisplayName);
  const [photoURL, setPhotoURL] = useState(currentPhotoURL);
  const [selectedPresetBg, setSelectedPresetBg] = useState(currentAvatarColor);
  const [isCustomUrlOpen, setIsCustomUrlOpen] = useState(Boolean(currentPhotoURL));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Sync state if userProfile or isOpen updates
  useEffect(() => {
    if (isOpen) {
      setDisplayName(currentDisplayName);
      setPhotoURL(currentPhotoURL);
      setSelectedPresetBg(currentAvatarColor);
      setErrorMessage(null);
      setIsCustomUrlOpen(Boolean(currentPhotoURL));

      setTimeout(() => {
        nameInputRef.current?.focus();
      }, 100);
    }
  }, [isOpen, currentDisplayName, currentPhotoURL, currentAvatarColor]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !currentUser) return null;

  const currentInitials = (displayName || currentUser.email || "U").charAt(0).toUpperCase();

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = displayName.trim();
    if (!trimmed) {
      setErrorMessage(t("nameRequired"));
      return;
    }
    if (trimmed.length < 2) {
      setErrorMessage(t("nameTooShort"));
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      await updateUserProfile({
        displayName: trimmed,
        photoURL: isCustomUrlOpen && photoURL.trim() ? photoURL.trim() : null,
        avatarColor: isCustomUrlOpen && photoURL.trim() ? null : selectedPresetBg,
      });

      showToast(t("profileUpdatedSuccess"), "success");
      onClose();
    } catch (err: any) {
      console.error("Failed to update user profile:", err);
      setErrorMessage(err.message || t("authError"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const memberSinceFormatted = () => {
    try {
      const dateVal = userProfile?.createdAt || currentUser.metadata?.creationTime;
      if (!dateVal) return "2026";
      const date = typeof dateVal === "string" ? new Date(dateVal) : (dateVal as any).toDate?.() || new Date();
      return new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }).format(date);
    } catch {
      return "2026";
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-settings-title"
    >
      <div
        ref={modalRef}
        className="w-full max-w-lg bg-white dark:bg-[#0e1521] border border-slate-200 dark:border-[#1a2639] rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-[#1a2639] shrink-0 bg-slate-50/50 dark:bg-[#0e1521]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-900/60 text-[#05a1f6] flex items-center justify-center shadow-xs">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 id="user-settings-title" className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {t("userSettings")}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t("userSettingsSubtitle")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-100 dark:border-[#1a2639] px-5 sm:px-6 gap-2 bg-white dark:bg-[#0e1521]">
          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className={`py-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === "profile"
                ? "border-[#05a1f6] text-[#05a1f6]"
                : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <User className="w-4 h-4" />
            <span>{t("profileTab")}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("preferences")}
            className={`py-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === "preferences"
                ? "border-[#05a1f6] text-[#05a1f6]"
                : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>{t("accountPreferencesTab")}</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {activeTab === "profile" && (
            <form onSubmit={handleSaveProfile} className="space-y-5">
              {errorMessage && (
                <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 text-xs font-semibold">
                  {errorMessage}
                </div>
              )}

              {/* Avatar Preview & Style Selector */}
              <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-[#121c2d] border border-slate-100 dark:border-[#1a2639]">
                <div className="relative group shrink-0">
                  <div
                    className={`w-20 h-20 rounded-2xl bg-gradient-to-tr ${selectedPresetBg} text-white flex items-center justify-center font-black text-2xl shadow-md ring-4 ring-white dark:ring-[#0e1521] overflow-hidden`}
                  >
                    {photoURL ? (
                      <img
                        src={photoURL}
                        alt={displayName || "User"}
                        className="w-full h-full object-cover"
                        onError={() => setPhotoURL("")}
                      />
                    ) : (
                      <span>{currentInitials}</span>
                    )}
                  </div>
                  <span className="absolute bottom-0 end-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0e1521]" />
                </div>

                <div className="flex-1 text-center sm:text-start space-y-1.5">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {t("avatarLabel")}
                  </span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t("choosePresetAvatar")}
                  </p>
                  <div className="flex items-center justify-center sm:justify-start gap-2 pt-1 flex-wrap">
                    {PRESET_AVATARS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setSelectedPresetBg(preset.bg);
                          setPhotoURL("");
                        }}
                        title={preset.label}
                        className={`w-6 h-6 rounded-lg bg-gradient-to-tr ${preset.bg} cursor-pointer transition-transform hover:scale-110 active:scale-95 ${
                          !photoURL && selectedPresetBg === preset.bg
                            ? "ring-2 ring-offset-2 ring-[#05a1f6] dark:ring-offset-[#121c2d]"
                            : ""
                        }`}
                      />
                    ))}

                    <button
                      type="button"
                      onClick={() => setIsCustomUrlOpen((prev) => !prev)}
                      title={t("customAvatarUrl")}
                      className={`h-6 px-2 text-[10px] font-bold rounded-lg border cursor-pointer transition-colors flex items-center gap-1 ${
                        isCustomUrlOpen
                          ? "bg-[#05a1f6] text-white border-[#05a1f6]"
                          : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                    >
                      <ImageIcon className="w-3 h-3" />
                      <span>URL</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Optional Custom Image URL Input */}
              {isCustomUrlOpen && (
                <div className="space-y-1.5 animate-in fade-in duration-150">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {t("customAvatarUrl")}
                  </label>
                  <input
                    type="url"
                    value={photoURL}
                    onChange={(e) => setPhotoURL(e.target.value)}
                    placeholder={t("avatarUrlPlaceholder")}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121c2d] text-slate-900 dark:text-white text-xs placeholder:text-slate-400 focus:outline-hidden focus:border-[#05a1f6] focus:ring-2 focus:ring-[#05a1f6]/20 transition"
                  />
                </div>
              )}

              {/* Full Name Input (Editable) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="user-fullname-input"
                    className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
                  >
                    <span>{t("fullNameLabel")}</span>
                    <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {displayName.length}/50
                  </span>
                </div>
                <input
                  id="user-fullname-input"
                  ref={nameInputRef}
                  type="text"
                  maxLength={50}
                  value={displayName}
                  onChange={(e) => {
                    setDisplayName(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder={t("fullNamePlaceholder")}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121c2d] text-slate-900 dark:text-white text-sm font-semibold placeholder:text-slate-400 focus:outline-hidden focus:border-[#05a1f6] focus:ring-2 focus:ring-[#05a1f6]/20 transition shadow-2xs"
                  required
                />
              </div>

              {/* Readonly Account Email Display */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {t("accountEmail")}
                </label>
                <div className="w-full h-11 px-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-600 dark:text-slate-400 text-xs font-semibold flex items-center justify-between">
                  <div className="flex items-center gap-2 truncate">
                    <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">{currentUser.email}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md shrink-0">
                    <ShieldCheck className="w-3 h-3" />
                    <span>{t("verifiedAccount")}</span>
                  </span>
                </div>
              </div>

              {/* Submit Save Button */}
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-[#05a1f6] hover:bg-[#028ffe] text-white text-xs font-bold shadow-md shadow-[#05a1f6]/25 transition-all cursor-pointer flex items-center gap-2 active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{t("saving")}</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>{t("saveProfile")}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {activeTab === "preferences" && (
            <div className="space-y-6">
              {/* Theme Settings (System / Light / Dark) */}
              <div className="space-y-2.5">
                <label className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sun className="w-4 h-4 text-[#05a1f6]" />
                  <span>{t("appearance")}</span>
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {/* System Default Option */}
                  <button
                    type="button"
                    onClick={() => setThemeMode("system")}
                    className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                      themeMode === "system"
                        ? "border-[#05a1f6] bg-[#05a1f6]/10 text-[#05a1f6] font-bold shadow-xs"
                        : "border-slate-200 dark:border-[#1a2639] bg-slate-50/50 dark:bg-[#121c2d] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    <Laptop className="w-5 h-5" />
                    <span className="text-xs font-bold">{t("systemThemeLabel")}</span>
                    <span className="text-[10px] text-slate-400 leading-tight hidden sm:block">
                      {theme === "dark" ? "(Dark)" : "(Light)"}
                    </span>
                  </button>

                  {/* Light Mode */}
                  <button
                    type="button"
                    onClick={() => setThemeMode("light")}
                    className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                      themeMode === "light"
                        ? "border-[#05a1f6] bg-[#05a1f6]/10 text-[#05a1f6] font-bold shadow-xs"
                        : "border-slate-200 dark:border-[#1a2639] bg-slate-50/50 dark:bg-[#121c2d] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    <Sun className="w-5 h-5 text-amber-500" />
                    <span className="text-xs font-bold">{t("lightThemeLabel")}</span>
                  </button>

                  {/* Dark Mode */}
                  <button
                    type="button"
                    onClick={() => setThemeMode("dark")}
                    className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                      themeMode === "dark"
                        ? "border-[#05a1f6] bg-[#05a1f6]/10 text-[#05a1f6] font-bold shadow-xs"
                        : "border-slate-200 dark:border-[#1a2639] bg-slate-50/50 dark:bg-[#121c2d] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    <Moon className="w-5 h-5 text-indigo-400" />
                    <span className="text-xs font-bold">{t("darkThemeLabel")}</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-400">
                  {t("systemThemeDesc")}
                </p>
              </div>

              {/* Language Selection */}
              <div className="space-y-2.5">
                <label className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Languages className="w-4 h-4 text-[#05a1f6]" />
                  <span>{t("languageSetting")}</span>
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setLanguage("ar")}
                    className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      language === "ar"
                        ? "border-[#05a1f6] bg-[#05a1f6]/10 text-[#05a1f6] font-bold shadow-xs"
                        : "border-slate-200 dark:border-[#1a2639] bg-slate-50/50 dark:bg-[#121c2d] text-slate-700 dark:text-slate-300 hover:border-slate-300"
                    }`}
                  >
                    <span className="text-xs font-bold">{t("arabicLang")}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setLanguage("en")}
                    className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      language === "en"
                        ? "border-[#05a1f6] bg-[#05a1f6]/10 text-[#05a1f6] font-bold shadow-xs"
                        : "border-slate-200 dark:border-[#1a2639] bg-slate-50/50 dark:bg-[#121c2d] text-slate-700 dark:text-slate-300 hover:border-slate-300"
                    }`}
                  >
                    <span className="text-xs font-bold">{t("englishLang")}</span>
                  </button>
                </div>
              </div>

              {/* Account Metadata (UID & Member Since) */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#121c2d] border border-slate-100 dark:border-[#1a2639] space-y-3">
                <span className="text-xs font-bold text-slate-900 dark:text-white block">
                  {t("accountDetails")}
                </span>

                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>{t("memberSince")}</span>
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-200">
                    {memberSinceFormatted()}
                  </span>
                </div>
              </div>

              {/* Close Button */}
              <div className="pt-2 flex items-center justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition cursor-pointer"
                >
                  {t("close")}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
