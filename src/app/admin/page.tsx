import type { Metadata } from "next";
import { adminTextFor } from "@/components/admin/admin-text";
import { Dashboard } from "@/components/admin/dashboard";
import { SignIn } from "@/components/admin/sign-in";
import { MessagePage } from "@/components/ui/message-page";
import { LanguageSwitch } from "@/components/ui/language-switch";
import { adminAccess } from "@/server/admin";
import { fromStored } from "@/server/content";
import { readHouse } from "@/server/house";
import { requestLocale } from "@/server/session";
import { getStore } from "@/server/store";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: adminTextFor(await requestLocale()).pageTitle,
    robots: { index: false, follow: false },
  };
}

async function load() {
  try {
    const store = getStore();
    const [stored, house] = await Promise.all([store.readContent(), readHouse(store, Date.now())]);
    return { initial: fromStored(stored), ordersToday: house.state.orders.length };
  } catch (error) {
    console.error(error);
    return null;
  }
}

export default async function AdminPage() {
  const text = adminTextFor(await requestLocale());
  const access = await adminAccess();
  if (access === "signed_out") return <SignIn />;
  const content = access === "signed_in" ? await load() : null;
  if (content) return <Dashboard {...content} />;
  return (
    <MessagePage {...(access === "signed_in" ? text.broken : text.closed)}>
      <LanguageSwitch />
    </MessagePage>
  );
}
