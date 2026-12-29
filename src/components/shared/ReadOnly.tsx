/** Shows a form for viewing only: every field is disabled and its buttons are hidden. */
export function ReadOnly({ when, children }: { when: boolean; children: React.ReactNode }) {
  if (!when) return <>{children}</>;
  return (
    <fieldset disabled className="min-w-0 [&_button]:hidden">
      {children}
    </fieldset>
  );
}
