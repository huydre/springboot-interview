import { useEffect, useState } from "react";
import { useAuth, displayName } from "../auth/use-auth";
import { supabase } from "../lib/supabase";
import { syncProgress } from "../lib/cloud-progress";
import { openAuth } from "../lib/auth-ui";
import { toastAfterReload } from "../lib/toast";
import { Avatar } from "./ui/avatar";
import { discardGuestProgress, hasGuestProgress, importGuestProgress, ownsActiveScope } from "../lib/storage-scope";

/** Header control: sign-in button, or the account menu. Also pulls cloud progress once per sign-in. */
export function AccountButton() {
  const { user, ready, enabled } = useAuth();
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    // The storage namespace belongs to another scope (just signed in, signed out, or the session expired): reload so main.tsx swaps it in before the app reads storage.
    if (ready && !ownsActiveScope(user?.id ?? null)) {
      toastAfterReload("info", user ? "Đã đăng nhập" : "Đã đăng xuất", user ? "Đang mở tiến độ của tài khoản này." : "Hẹn gặp lại bạn.");
      location.reload();
      return;
    }
    if (!user) return;
    const key = `interviewlab.synced.${user.id}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    syncProgress(user.id).then((changed) => { if (changed) { toastAfterReload("success", "Đã khôi phục tiến độ", "Tiến độ học của bạn đã được đồng bộ."); location.reload(); } });
  }, [user, ready]);

  if (!enabled || !ready) return null;
  if (!user) {
    return (
      <button className="btn primary account-in" onClick={() => openAuth()}>Đăng nhập</button>
    );
  }
  const name = displayName(user);
  return (
    <div className="account">
      <button className="icon-btn account-avatar" aria-label={`Tài khoản ${name}`} aria-expanded={menu} onClick={() => setMenu((v) => !v)}><Avatar seed={user.id} size={40} title={name} /></button>
      {menu && (
        <div className="account-menu" onMouseLeave={() => setMenu(false)}>
          <strong>{name}</strong>
          <small>{user.email}</small>
          {hasGuestProgress() && (
            <>
              <button className="btn" onClick={() => { importGuestProgress(); sessionStorage.removeItem(`interviewlab.synced.${user.id}`); toastAfterReload("success", "Đã nhập tiến độ", "Tiến độ khi chưa đăng nhập đã được thêm vào tài khoản này."); location.reload(); }}>Nhập tiến độ khi chưa đăng nhập vào tài khoản này</button>
              <button className="btn ghost" onClick={() => { discardGuestProgress(); setMenu(false); }}>Bỏ tiến độ khi chưa đăng nhập</button>
            </>
          )}
          <button className="btn" onClick={async () => { await supabase?.auth.signOut(); sessionStorage.clear(); toastAfterReload("info", "Đã đăng xuất", "Hẹn gặp lại bạn."); location.reload(); }}>Đăng xuất</button>
        </div>
      )}
    </div>
  );
}
