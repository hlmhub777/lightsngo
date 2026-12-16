import { createClient } from "@/lib/supabase/server";
import PitStopGame from "@/components/PitStopGame";

export const metadata = {
  title: "LightsNGo Pit Stop — stop on the line",
  description:
    "Roll down the pit lane at 80 km/h, tap once to brake and stop your nose exactly on the yellow line. Closest stop wins the all-time leaderboard.",
};

export default async function PitStopPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Open to everyone: guests can play; saving a score needs an account.
  return (
    <div className="mx-auto w-full max-w-md">
      <PitStopGame userId={user?.id ?? null} />
    </div>
  );
}
