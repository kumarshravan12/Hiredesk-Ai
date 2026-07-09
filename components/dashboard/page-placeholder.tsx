export function PagePlaceholder({
  title,
  description = "Content coming soon.",
}: {
  title: string
  description?: string
}) {
  return (
    <div className="flex flex-1 flex-col gap-1 p-6">
      <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  )
}
