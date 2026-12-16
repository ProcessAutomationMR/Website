export function PageReady({ ready = true }: { ready?: boolean }) {
  if (!ready) return null;
  return <div data-page-ready="true" hidden />;
}
