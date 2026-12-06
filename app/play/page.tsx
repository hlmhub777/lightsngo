export const metadata = {
  title: "LightsNGo Dash — F1 reaction game",
  description:
    "React to the start lights, get the best launch, then dodge slow cars and debris. How far can you go?",
};

export default function PlayPage() {
  return (
    <div className="mx-auto w-full max-w-md">
      <iframe
        src="/dash.html"
        title="LightsNGo Dash"
        className="block h-[calc(100dvh-57px)] w-full border-0"
        allow="autoplay"
      />
    </div>
  );
}
