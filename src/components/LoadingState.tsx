type LoadingStateProps = {
  label?: string;
};

export default function LoadingState({ label = 'Loading...' }: LoadingStateProps) {
  return (
    <div className="state state--loading" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <div>{label}</div>
    </div>
  );
}

