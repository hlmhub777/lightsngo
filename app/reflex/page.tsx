import { createClient } from "@/lib/supabase/server";
import ReflexGame from "@/components/ReflexGame";

export const metadata = {
  title: "F1 Reflex Test — are you as fast as an F1 driver? | LightsNGo",
  description:
    "Wait for the five red lights to go out, then tap. F1 drivers react in about 0.2 seconds. Free to play, no account needed.",
  openGraph: {
    title: "Are your reflexes F1 fast?",
    description: "Lights out and away you go. F1 drivers react in about 0.2 s. Can you beat them?",
    url: "https://lightsngo.com/reflex",
  },
};

// Open to everyone: no account needed to play. Saving a time needs an account.
export default async function ReflexPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return <ReflexGame userId={user?.id ?? null} />;
}
