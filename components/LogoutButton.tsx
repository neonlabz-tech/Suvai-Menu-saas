"use client";

import { LogOut } from "lucide-react";

export default function LogoutButton() {
  return (
    <button
      type="button"
      className="btn small sh-logout"
      aria-label="Sign out"
      title="Sign out"
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        window.location.href = "/login";
      }}
    >
      <LogOut size={16} strokeWidth={2.2} aria-hidden="true" />
    </button>
  );
}
