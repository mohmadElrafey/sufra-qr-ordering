import type { ReactNode } from "react";
import { LiveProvider } from "@/client/live-context";
import { LanguageSwitch } from "@/components/ui/language-switch";
import { MessagePage } from "@/components/ui/message-page";
import { dictionaryFor } from "@/i18n";
import { loadRestaurant } from "@/server/pages";
import { requestLocale } from "@/server/session";
import { staffAccess } from "@/server/staff";
import { StaffSignIn } from "./staff-sign-in";

/**
 * Wraps every staff page. Without a session the visitor gets the sign-in form and not one byte of
 * the restaurant's orders; with one, the page gets the whole restaurant.
 */
export async function StaffGate({ children }: { children: ReactNode }) {
  const access = await staffAccess();
  if (access === "signed_out") return <StaffSignIn />;
  if (access === "not_configured") {
    const { staff } = dictionaryFor(await requestLocale());
    return (
      <MessagePage title={staff.closedTitle} body={staff.closedBody}>
        <LanguageSwitch />
      </MessagePage>
    );
  }
  return (
    <LiveProvider side="staff" snapshot={await loadRestaurant("staff")}>
      {children}
    </LiveProvider>
  );
}
