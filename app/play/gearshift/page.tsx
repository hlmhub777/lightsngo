import { createClient } from "@/lib/supabase/server";
import GearShiftGame from "@/components/GearShiftGame";

export const metadata = {
  title: "LightsNGo Gear Shift — tap on the perfect shift",
  description:
    "The shift lights fill up: green, red, blue. Tap the moment all 15 are lit. Seven shifts, every gear faster. Fewest milliseconds off wins the all-time leaderboard.",
};

export default async function GearShiftPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Open to everyone: guests can play; saving a score needs an account.
  return (
    <div className="mx-auto w-full max-w-md">
      <GearShiftGame userId={user?.id ?? null} />
    </div>
  );
}
