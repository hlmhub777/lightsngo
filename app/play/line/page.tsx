import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import RacingLineGame from "@/components/RacingLineGame";

export const metadata = {
  title: "LightsNGo Racing Line — Monaco",
  description:
    "One lap of Monaco from the back of the grid. A better racing line carries more speed: pass them all and set the fastest lap.",
};

export default async function RacingLinePage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/play/line");

  return (
    <div className="mx-auto w-full max-w-md">
      <RacingLineGame userId={user.id} />
    </div>
  );
}
