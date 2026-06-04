type StatusMessageProps = {
  type?: "info" | "error" | "success";
  children: React.ReactNode;
};

export function StatusMessage({ type = "info", children }: StatusMessageProps) {
  const styles = {
    info: "border-slate-200 bg-slate-50 text-slate-700",
    error: "border-red-200 bg-red-50 text-red-700",
    success: "border-emerald-200 bg-emerald-50 text-emerald-700"
  };

  return (
    <div className={`rounded-md border px-3 py-2 text-sm ${styles[type]}`}>
      {children}
    </div>
  );
}
