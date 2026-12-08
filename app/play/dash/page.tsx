import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashGame from "@/components/DashGame";

export const metadata = {
  title: "LightsNGo Dash — F1 reaction game",
  description:
    "React to the start lights, get the best launch, then dodge slow cars and debris. Compete with every LightsNGo fan on the all-time leaderboard.",
};

export default async function PlayPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // The game and leaderboard are for LightsNGo members only.
  if (!user) redirect("/login?next=/play/dash");

  return (
    <div className="mx-auto w-full max-w-md">
      <DashGame userId={user.id} />
    </div>
  );
}
