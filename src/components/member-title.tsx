/** Display-only custom community title (e.g. Coach, Captain) set by club admins. */
export function MemberTitle({ title }: { title?: string }) {
  if (!title) return null;
  return <span className="inline-flex items-center rounded-full border border-primary/40 px-2 py-0.5 text-xs font-medium text-primary">{title}</span>;
}
