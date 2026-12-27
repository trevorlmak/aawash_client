export default function Spinner() {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      <div className="w-9 h-9 border-4 border-slate-200 border-t-ink rounded-full animate-spin" />
      <p className="text-sm text-slate-400 mt-3">Loading...</p>
    </div>
  );
}
