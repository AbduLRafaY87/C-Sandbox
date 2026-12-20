/** Sets the browser tab's title. React moves it into the document head. */
export function PageTitle({ children }: { children: string }) {
  return <title>{`${children} · C-Sandbox`}</title>
}
