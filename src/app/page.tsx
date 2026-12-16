import { LiveProvider } from "@/client/live-context";
import { DemoStage } from "@/components/demo/demo-stage";
import { loadHome } from "@/server/pages";
import { requestLocale } from "@/server/session";

export default async function HomePage() {
  const { id, snapshot } = await loadHome(await requestLocale());
  return (
    <LiveProvider id={id} snapshot={snapshot}>
      <DemoStage />
    </LiveProvider>
  );
}
